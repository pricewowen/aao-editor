<?php
/*
Ace Attorney Offline Editor - Import a trial or a case file
Served by router.php with app/ as the working directory.

The browser reads the file and sends what it needs here, one request at a time:
start, file (for each file to keep), create and save (for each trial), series, then finish.
If anything fails, undo removes what was added.

*/

include('common_render.php');
includeScript('layout/common.php');
require_once __DIR__ . '/layout.php';

$files_dir = getCfg('trialdata_dir') . 'files/';

class ImportError extends Exception {}

function answer($data, $status = 200)
{
	http_response_code($status);
	header('Content-Type: application/json; charset=UTF-8');
	echo json_encode($data);
	exit;
}

// Paths of AAO's built-in files on this PC, such as images/evidence/Badge.png
function listBuiltInFiles()
{
	$paths = array();
	foreach(array('images' => 'picture_dir', 'music' => 'music_dir', 'sounds' => 'sounds_dir') as $folder => $setting)
	{
		$root = realpath(getCfg($setting));
		if($root === false)
		{
			continue;
		}
		foreach(new RecursiveIteratorIterator(new RecursiveDirectoryIterator($root, FilesystemIterator::SKIP_DOTS)) as $file)
		{
			if(preg_match('/\.(gif|png|jpg|mp3)$/', $file->getFilename()))
			{
				$paths[] = $folder . str_replace('\\', '/', substr($file->getPathname(), strlen($root)));
			}
		}
	}
	return $paths;
}

// The log of an import that is in progress holds the numbers of the trials it added
function readImportLog($folder)
{
	$log = @file_get_contents($folder . 'import.log');
	if($log === false)
	{
		throw new ImportError('import_failed');
	}
	return array_map('intval', array_filter(explode("\n", $log)));
}

function removeFolder($folder)
{
	foreach(array_diff(scandir($folder), array('.', '..')) as $name)
	{
		unlink($folder . $name);
	}
	rmdir($folder);
}

function runImportStep($action, $files_dir)
{
	global $db;
	
	$author = UserDataHandler::getCurrentUser();
	
	if($action === 'start')
	{
		do
		{
			$token = bin2hex(random_bytes(4));
		}
		while(file_exists($files_dir . $token));
		
		if(!mkdir($files_dir . $token, 0777, true) OR file_put_contents($files_dir . $token . '/import.log', '') === false)
		{
			throw new ImportError('import_write_failed');
		}
		return array('token' => $token, 'built_in_files' => listBuiltInFiles());
	}
	
	$token = (string) ($_GET['token'] ?? '');
	if(!preg_match('/^[0-9a-f]{8}$/D', $token))
	{
		throw new ImportError('import_failed');
	}
	$folder = $files_dir . $token . '/';
	$added = readImportLog($folder);
	
	switch($action)
	{
		case 'file':
			$name = (string) ($_GET['name'] ?? '');
			// Same list as in app/Javascript/import.js
			if(!preg_match('/^[A-Za-z0-9_][A-Za-z0-9._-]{0,120}\.(gif|png|jpe?g|webp|bmp|svg|mp3|wav|ogg|opus|m4a)$/Di', $name) OR file_exists($folder . $name))
			{
				throw new ImportError('import_failed');
			}
			$body = file_get_contents('php://input');
			if(file_put_contents($folder . $name, $body) !== strlen($body))
			{
				throw new ImportError('import_write_failed');
			}
			return array();
		
		case 'create':
			$title = trim((string) preg_replace('/[\p{Z}\p{C}]+/u', ' ', (string) ($_GET['title'] ?? '')));
			$title = mb_substr($title === '' ? l('import_untitled') : $title, 0, 200, 'UTF-8');
			
			// Every trial here belongs to the user, so keep the name of another author in the title
			$credit = trim((string) preg_replace('/[\p{Z}\p{C}]+/u', ' ', (string) ($_GET['author'] ?? '')));
			if($credit !== '' AND mb_strtolower($credit, 'UTF-8') !== mb_strtolower($author->getName(), 'UTF-8'))
			{
				$credit = ' ' . lr('import_credit', array('author' => mb_substr($credit, 0, 60, 'UTF-8')));
				if(mb_substr($title, -mb_strlen($credit, 'UTF-8'), null, 'UTF-8') !== $credit)
				{
					$title .= $credit;
				}
			}
			
			$language = (string) ($_GET['language'] ?? '');
			if(!in_array($language, getListTrialLanguages(), true))
			{
				$language = $author->getLanguage();
			}
			
			TrialMetadataHandler::create($author, $title, $language);
			$row = $db->sql_fetchrow($db->sql_query('SELECT last_insert_rowid() AS id'));
			file_put_contents($folder . 'import.log', $row['id'] . "\n", FILE_APPEND);
			return array('id' => intval($row['id']), 'title' => $title);
		
		case 'save':
			$id = intval($_GET['trial_id'] ?? 0);
			if(!in_array($id, $added, true))
			{
				throw new ImportError('import_failed');
			}
			$contents = file_get_contents('php://input');
			$trial_data = strpos($contents, "//Definition//Def6\n") === 0 ? json_decode(substr($contents, 19), true) : null;
			if(!is_array($trial_data) OR !isset($trial_data['frames']) OR !is_array($trial_data['frames']))
			{
				throw new ImportError('import_not_case');
			}
			$file = TrialMetadataHandler::getHandlerFor($id)->getTrialFile();
			$file->writeContents($contents);
			clearstatcache();
			if(filesize($file->getFilePath()) !== strlen($contents))
			{
				throw new ImportError('import_write_failed');
			}
			return array();
		
		case 'series':
			$ids = array_map('intval', explode(',', (string) ($_GET['trial_ids'] ?? '')));
			if(count($ids) === 0 OR array_diff($ids, $added))
			{
				throw new ImportError('import_failed');
			}
			$trials = array_map(array('TrialMetadataHandler', 'getHandlerFor'), $ids);
			
			$title = trim((string) preg_replace('/[\p{Z}\p{C}]+/u', ' ', (string) ($_GET['title'] ?? '')));
			$title = $unique_title = mb_substr($title === '' ? l('import_untitled') : $title, 0, 200, 'UTF-8');
			for($i = 2; seriesExists($author, $trials[0]->getLanguage(), $unique_title); $i++)
			{
				$unique_title = $title . ' (' . $i . ')';
			}
			TrialSequenceHandler::create($author, $unique_title, $trials);
			return array('title' => $unique_title);
		
		case 'finish':
			unlink($folder . 'import.log');
			if(count(scandir($folder)) === 2)
			{
				rmdir($folder);
			}
			return array();
		
		case 'undo':
			foreach($added as $id)
			{
				$trial = TrialMetadataHandler::getHandlerFor($id);
				if($trial != null)
				{
					// An empty trial is deleted without a safety copy
					$trial->getTrialFile()->writeContents('');
					clearstatcache();
					$trial->delete();
				}
			}
			removeFolder($folder);
			return array();
	}
	
	throw new ImportError('import_failed');
}

function seriesExists($author, $language, $title)
{
	global $db;
	
	$result = $db->sql_query('SELECT 1 FROM ' . TrialMetadataHandlerV5::$DBV5_TRIALS_TABLE . '
		WHERE ' . TrialMetadataHandlerV5::$DBV5_TRIALS_AUTHOR . ' = ' . intval($author->getId()) . '
			AND ' . TrialMetadataHandlerV5::$DBV5_TRIALS_LANG . ' = \'' . $db->sql_escape($language) . '\'
			AND ' . TrialMetadataHandlerV5::$DBV5_TRIALS_GROUP . ' = \'' . $db->sql_escape(TrialMetadataHandlerV5::encodeV5String($title)) . '\'');
	return (bool) $db->sql_fetchrow($result);
}

if($_SERVER['REQUEST_METHOD'] === 'POST')
{
	try
	{
		answer(runImportStep((string) ($_GET['action'] ?? ''), $files_dir));
	}
	catch(ImportError $e)
	{
		answer(array('error' => $e->getMessage()), 400);
	}
	catch(Throwable $e)
	{
		error_log($e);
		answer(array('error' => 'import_failed'), 500);
	}
}

layout_header(array(), 'import');
layout_managerTabs('import_title');

?>

<section class="open">
	<p><?php el('import_intro'); ?></p>
	<ul>
		<li><?php el('import_type_case'); ?></li>
		<li><?php el('import_type_text'); ?></li>
	</ul>
	<p><?php el('import_new'); ?></p>
	
	<p id="import-picker">
		<?php el('import_choose'); ?>
		<button type="button" id="import-browse" aria-describedby="import-file-name" disabled="disabled"><?php el('import_browse'); ?></button>
		<span id="import-file-name" role="status"><?php el('import_no_file'); ?></span>
		<input type="file" id="import-file" accept=".aaocase,.zip,.txt" hidden="hidden" />
	</p>
	
	<div class="centered">
		<button id="import-start" class="big" disabled="disabled"><?php el('import_start'); ?></button>
		<p id="import-status" role="status"></p>
	</div>
	
	<div id="import-result" hidden="hidden">
		<h2><?php el('import_added'); ?></h2>
		<ul id="import-trials"></ul>
		<p id="import-kept" hidden="hidden"><?php el('import_kept_help'); ?></p>
	</div>
</section>

<?php

layout_footer();
