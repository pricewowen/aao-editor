<?php
/*
Ace Attorney Offline Editor - Layout shared by the pages added in local/
They use the same tabs and error message as the trial manager.

*/

language_load_file('manager');
language_load_file('offline');

// Tabs leading back to the manager, and to the trial if there is one. The page's own section must have the class "open".
function layout_managerTabs($title, $trial = null)
{
	$trial_url = $trial ? 'manager.php?edit_trial_id=' . rawurlencode($trial->getId()) : null;
?>
<nav class="section-tabs">
	<span class="tab"><a class="tab_link" href="manager.php"><?php el('trial_manager'); ?></a></span>
<?php
	if($trial)
	{
?>	<span class="tab"><a class="tab_link" style="display: inline-block; max-width: 6em; overflow: hidden; text-overflow: ellipsis; white-space: nowrap" title="<?php e($trial->getTitle()); ?>" href="<?php e($trial_url); ?>"><?php e($trial->getTitle()); ?></a></span>
<?php
	}
?>	<span class="tab open"><span class="tab_link"><?php el($title); ?></span><a class="close button" href="<?php e($trial ? $trial_url : 'manager.php'); ?>">×</a></span>
</nav>
<?php
}

// Error message with a link back, as in db_op.php
function layout_errorSection($error, $trial = null)
{
?>
<section class="centered open">
	<p class="error">
		<?php el($error); ?>
	</p>
	<a class="big error button" href="manager.php<?php if($trial) { ?>?edit_trial_id=<?php eu($trial->getId()); } ?>">⇐</a>
</section>
<?php
}
