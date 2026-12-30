<?php
/*
Ace Attorney Offline Editor - Export a trial or series as a case file for AAO Offline Player
Served by router.php with app/ as the working directory.

The page shows the options. With &data, it gives one trial's data to app/Javascript/export_player.js,
which makes the case file in the browser.

*/

include('common_render.php');
includeScript('layout/common.php');

language_load_file('offline');

$trial = TrialMetadataHandler::getHandlerFor(intval($_GET['trial_id'] ?? 0));
if($trial != null AND !$trial->exists())
{
	$trial = null;
}

// Name of the trial's data file, which never changes
function getTrialCode($trial)
{
	return basename($trial->getTrialFile()->getFilePath(), '.txt');
}

// The player knows cases by number, and numbers from this PC would clash with those of the website.
// Use a high number that stays the same each time the trial is exported.
function getCaseNumber($trial)
{
	return 0x40000000 + hexdec(substr(md5(getTrialCode($trial)), 0, 7));
}

if(isset($_GET['data']))
{
	$error = null;
	if($trial == null)
	{
		$error = 'export_not_found';
	}
	elseif(filesize($trial->getTrialFile()->getFilePath()) == 0)
	{
		$error = 'export_empty';
	}
	else
	{
		$file = $trial->getTrialFile();
		$json = $file->getTrialData();
		if(!is_array(json_decode($json, true)))
		{
			$error = 'export_unreadable';
		}
	}
	
	header('Content-Type: application/json; charset=UTF-8');
	header('Cache-Control: no-store');
	if($error)
	{
		echo json_encode(array('error' => $error));
	}
	else
	{
		echo '{"info":' . json_encode(array(
			'id' => getCaseNumber($trial),
			'title' => $trial->getTitle(),
			'author' => $trial->getAuthor()->getName(),
			'author_id' => $trial->getAuthor()->getId(),
			'language' => $trial->getLanguage(),
			'last_edit_date' => $file->getLastModificationDate()
		)) . ',"trial":' . $json . '}';
	}
	exit;
}

$series = null;
if($trial)
{
	$sequence = $trial->getParentSequence();
	$trials = array($trial);
	if($sequence != null)
	{
		$trials = array();
		for($i = 0; $i < $sequence->getNumElts(); $i++)
		{
			$trials[] = $sequence->getEltAt($i);
		}
	}
	$parts = array();
	foreach($trials as $part)
	{
		$parts[] = array('trial_id' => $part->getId(), 'id' => getCaseNumber($part), 'title' => $part->getTitle());
	}
	$series = array(
		'trial_id' => $trial->getId(),
		'title' => $sequence ? $sequence->getTitle() : null,
		'parts' => $parts
	);
}

layout_header(array(), 'export_player');

?>

<section>
	<h1><?php el('player_title'); ?><?php if($trial) { ?>: <?php e($trial->getTitle()); } ?></h1>
<?php
if(!$trial)
{
?>
	<p class="error"><?php el('export_not_found'); ?></p>
<?php
}
else
{
?>
	<p><?php el('player_intro'); ?> <a href="https://github.com/TheMystery28/aao-offline-player" target="_blank" rel="noopener noreferrer">AAO Offline Player</a></p>
	<p><?php el('player_links'); ?></p>
<?php
	if(count($series['parts']) > 1)
	{
?>
	<p>
		<label>
			<input type="checkbox" id="player-series" checked="checked" />
			<?php elr('player_series', array('title' => $series['title'], 'count' => count($series['parts']))); ?>
		</label>
	</p>
<?php
	}
?>
	<p>
		<button id="player-start" class="big" disabled="disabled" data-trials="<?php e(json_encode($series)); ?>"><?php el('player_start'); ?></button>
		<strong id="player-status" role="status"></strong>
	</p>
	
	<div id="player-missing" hidden="hidden">
		<p><strong><?php el('player_missing'); ?></strong></p>
		<ul id="player-missing-list"></ul>
	</div>
	
	<p id="player-jumps" hidden="hidden"><strong><?php el('player_jumps'); ?></strong> <span id="player-jumps-list"></span></p>
	
	<p id="player-done" hidden="hidden"><?php el('player_done_help'); ?></p>
<?php
}
?>
	<p><a class="button" href="manager.php"><?php el('back_to_manager'); ?></a></p>
</section>

<?php

layout_footer();
