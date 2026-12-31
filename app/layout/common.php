<?php

/**
 * Escape and echo string in HTML
 */
function e($string)
{
	echo htmlentities($string, ENT_COMPAT, 'UTF-8');
}

/**
 * Escape and echo string in URL in HTML tag
 */
function eu($string)
{
	e(rawurlencode($string));
}

/**
 * Echo language string
 */
function el($key)
{
	e(l($key));
}

/**
 * Echo language string with replacements
 */
function elr($key, $localevars)
{
	e(lr($key, $localevars));
}

function getCurrentPageRedirectUrl()
{
	$url = $_SERVER['SCRIPT_NAME'];
	if(!empty($_SERVER['QUERY_STRING']))
	{
		$url .= '?' . $_SERVER['QUERY_STRING'];
	}
	
	return $url;
}

/**
 * Echo a URL to a database operation with proper redirection
 */
function echoDbOpUrl()
{
	global $user;
	?>db_op.php?user_session_id=<?php eu($user->data['session_id']);?>&amp;redirect=<?php eu(getCurrentPageRedirectUrl());
}

/**
 * Layout for pages of the AAO site.
 */

function layout_header($stylesheets=array(), $main_script='simple_page')
{
	global $user, $phpbb_root_path, $phpEx;
	
	// Actually display page HTML header if page is displayed
	
	$user->add_lang('common');
	language_load_file('offline');
	
?><!DOCTYPE html>
<html>
<head>
	<meta charset="utf-8">
	<meta name="viewport" content="width=device-width, initial-scale=1">
	<title><?php e(getCfg('site_name'));?></title>
	<link rel="icon" type="image/svg+xml" href="img/favicon.svg" />
	<link rel="stylesheet" type="text/css" href="CSS/style_main.css" />
	<link rel="stylesheet" type="text/css" href="CSS/style_form.css" />
<?php
	foreach($stylesheets as $sheet)
	{
?>	<link rel="stylesheet" type="text/css" href="CSS/<?php eu($sheet);?>.css" />
<?php
	}
?>
	<script type="text/javascript">
		var user_language = '<?php echo language_backend('#CURRENT_LANG#'); ?>';
	</script>
	<script type="text/javascript" src="bridge.js.php?main=<?php eu($main_script);?>" async="async"></script>
</head>
<body class="site-page">
	<header class="tall s<?php e(rand(1, 4)); ?>">
		<h1 id="title"><img src="img/title_offline.svg" alt="<?php e(getCfg('site_name')); ?>" /></h1>
		
		<nav>
			<a href="manager.php"><?php el('manager'); ?></a>
			<a href="settings.php"><?php el('settings'); ?></a>
			<a href="about.php"><?php el('about'); ?></a>
		</nav>
	</header>
	
	<div id="content">
<?php
}

function layout_footer()
{
	//global $db; e($db->sql_num_queries()); // Uncomment to show number of sql queries for debug
?>
		<footer>
			<p><?php elr('offline_credit', array('year' => date('Y'))); ?><br />
			<?php el('offline_capcom'); ?></p>
			
			<p><strong><?php el('disclaimer_title'); ?>:</strong> <?php el('offline_disclaimer'); ?></p>
		</footer>
	</div>
	
</body>
<?php
}


/*
 * Layout for recurring elements
 */

// Link to a user
function echoUserLink($user)
{
?>
<span class="user"><?php e($user->getName()); ?></span>
<?php
}

