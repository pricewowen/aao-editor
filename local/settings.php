<?php
/*
Ace Attorney Offline Editor - Author name and interface language
Served by router.php with app/ as the working directory.

Trials are linked to the user's number, not the name. Changing the name in the user table
therefore renames the author of every trial at once, and nothing else has to change.

*/

include('common_render.php');
includeScript('layout/common.php');
require_once __DIR__ . '/layout.php';

$max_length = 40;
$languages = array('en' => 'English', 'fr' => 'Français', 'es' => 'Español', 'de' => 'Deutsch');
$current_user = UserDataHandler::getCurrentUser();
$name = $current_user->getName();
$error = false;

if($_SERVER['REQUEST_METHOD'] === 'POST')
{
	// Drop control characters and extra spaces. Invalid text gives null, which is refused below.
	$name = trim((string) preg_replace('/[\p{Z}\p{C}]+/u', ' ', (string) ($_POST['user_name'] ?? '')));
	$language = (string) ($_POST['user_language'] ?? '');
	
	if($name === '' OR mb_strlen($name, 'UTF-8') > $max_length OR !isset($languages[$language]))
	{
		$error = true;
	}
	else
	{
		$db->sql_query('UPDATE ' . USERS_TABLE . '
			SET username = \'' . $db->sql_escape($name) . '\',
				username_clean = \'' . $db->sql_escape(mb_strtolower($name, 'UTF-8')) . '\',
				user_lang = \'' . $db->sql_escape($language) . '\'
			WHERE user_id = ' . $current_user->getId());
		
		header('Location: /settings.php?saved');
		exit;
	}
}

layout_header();

?>

<section>
	<h1><?php el('settings'); ?></h1>
<?php
if($error)
{
?>
	<p class="error"><?php elr('settings_error', array('max' => $max_length)); ?></p>
<?php
}
elseif(isset($_GET['saved']))
{
?>
	<p role="status"><strong><?php el('settings_saved'); ?></strong></p>
<?php
}
?>
	<form method="post" action="settings.php">
		<h2><?php el('settings_name'); ?></h2>
		<p><?php el('settings_name_help'); ?></p>
		<label>
			<?php el('settings_name'); ?>
			<input type="text" name="user_name" value="<?php e($name); ?>" maxlength="<?php e($max_length); ?>" required="required" />
		</label>
		
		<h2><?php el('settings_language'); ?></h2>
		<p><?php el('settings_language_help'); ?></p>
		<label>
			<?php el('settings_language'); ?>
			<select name="user_language">
<?php
foreach($languages as $code => $label)
{
?>				<option value="<?php e($code); ?>" <?php if($current_user->getLanguage() == $code) { ?>selected="selected"<?php } ?>><?php e($label); ?></option>
<?php
}
?>
			</select>
		</label>
		
		<div class="centered">
			<input type="submit" class="big button" value="<?php el('save'); ?>" />
		</div>
	</form>
</section>

<?php

layout_footer();
