<?php
/*
Ace Attorney Offline Editor - Export a trial's data to paste into Ace Attorney Online
Served by router.php with app/ as the working directory.

*/

include('common_render.php');
includeScript('layout/common.php');
require_once __DIR__ . '/layout.php';

$trial = TrialMetadataHandler::getHandlerFor(intval($_GET['trial_id'] ?? 0));
$contents = null;
$error = null;

if($trial == null OR !$trial->exists())
{
	$trial = null;
	$error = 'export_not_found';
}
else
{
	$file = $trial->getTrialFile();
	if(filesize($file->getFilePath()) == 0)
	{
		$error = 'export_empty';
	}
	else
	{
		// Trials in an older format come out converted to the current one.
		try
		{
			$json = $file->getTrialData();
		}
		catch(Exception $e)
		{
			$json = null;
		}
		
		if($json === null)
		{
			$error = 'error_file_read';
		}
		elseif(is_array(json_decode($json, true)))
		{
			$contents = "//Definition//Def6\n" . $json;
		}
		else
		{
			$error = 'export_unreadable';
		}
	}
}

layout_header(array(), 'export');
layout_managerTabs('export_title', $trial);

if($error)
{
	layout_errorSection($error, $trial);
}
else
{
	$file_name = trim(preg_replace('/[^\p{L}\p{N}]+/u', '-', $trial->getTitle()), '-');
?>
<section class="open">
	<p><?php el('export_intro'); ?></p>
	
	<div id="export-files" hidden="hidden">
		<h2><?php el('export_files_title'); ?></h2>
		<p><?php el('export_files'); ?></p>
		<ul id="export-files-list" style="list-style: none; padding: 0"></ul>
	</div>
	
	<div id="export-jumps" hidden="hidden">
		<h2><?php el('export_jumps_title'); ?></h2>
		<p><?php el('export_jumps'); ?> <span id="export-jumps-list"></span></p>
	</div>
	
	<h2><?php el('export_steps'); ?></h2>
	<ol>
		<li><?php el('export_step_create'); ?></li>
		<li><?php el('export_step_copy'); ?></li>
		<li><?php el('export_step_paste'); ?> <a href="https://aaonline.fr/save.php" target="_blank" rel="noopener noreferrer">aaonline.fr/save.php</a></li>
		<li><?php el('export_step_check'); ?></li>
	</ol>
	
	<h2><?php el('export_data'); ?></h2>
	<textarea id="export-data" rows="8" style="width: 100%; box-sizing: border-box;" readonly="readonly" spellcheck="false"
		aria-label="<?php el('export_data'); ?>" data-file-name="<?php e($file_name === '' ? 'trial' : $file_name); ?>.txt"><?php e($contents); ?></textarea>
	<div class="centered">
		<button id="export-copy" class="big"><?php el('export_copy'); ?></button>
		<button id="export-download" class="big"><?php el('export_download'); ?></button>
		<p id="export-status" role="status"></p>
	</div>
</section>
<?php
}

layout_footer();
