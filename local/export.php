<?php
/*
Ace Attorney Offline Editor - Export a trial's data to paste into Ace Attorney Online
Served by router.php with app/ as the working directory.

*/

include('common_render.php');
includeScript('layout/common.php');

language_load_file('offline');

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
		$json = $file->getTrialData();
		if(is_array(json_decode($json, true)))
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

?>

<section>
	<h1><?php el('export_title'); ?><?php if($trial) { ?>: <?php e($trial->getTitle()); } ?></h1>
<?php
if($error)
{
?>
	<p class="error"><?php el($error); ?></p>
<?php
}
else
{
	$file_name = trim(preg_replace('/[^\p{L}\p{N}]+/u', '-', $trial->getTitle()), '-');
?>
	<p><?php el('export_intro'); ?></p>
	
	<div id="export-files" hidden="hidden">
		<p><strong><?php el('export_files'); ?></strong></p>
		<ul id="export-files-list"></ul>
	</div>
	
	<div id="export-jumps" hidden="hidden">
		<p><strong><?php el('export_jumps'); ?></strong> <span id="export-jumps-list"></span></p>
	</div>
	
	<ol>
		<li><?php el('export_step_create'); ?></li>
		<li>
			<?php el('export_step_copy'); ?><br />
			<button id="export-copy" class="big"><?php el('export_copy'); ?></button>
			<button id="export-download" class="big"><?php el('export_download'); ?></button>
			<strong id="export-status" role="status"></strong>
		</li>
		<li><?php el('export_step_paste'); ?> <a href="https://aaonline.fr/save.php" target="_blank" rel="noopener noreferrer">aaonline.fr/save.php</a></li>
		<li><?php el('export_step_check'); ?></li>
	</ol>
	
	<textarea id="export-data" rows="8" style="width: 100%; box-sizing: border-box;" readonly="readonly" spellcheck="false"
		aria-label="<?php el('export_data'); ?>" data-file-name="<?php e($file_name === '' ? 'trial' : $file_name); ?>.txt"><?php e($contents); ?></textarea>
<?php
}
?>
	<p><a class="button" href="manager.php"><?php el('back_to_manager'); ?></a></p>
</section>

<?php

layout_footer();
