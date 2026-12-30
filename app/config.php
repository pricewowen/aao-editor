<?php
/*
Ace Attorney Online - Configuration file
Offline version: trial data lives in ../trials, outside the served folder
*/

function getCfg($str, $language='PHP')
{
	static $conf = array(
		'site_name' => "Ace Attorney Offline Editor",
		
		//Resource directories
		'picture_dir' => "_test/test_install/resources/images/",
			'icon_subdir' => "chars/",
			'talking_subdir' => "chars/",
			'still_subdir' => "charsStill/",
			'startup_subdir' => "charsStartup/",
			'evidence_subdir' => "evidence/",
			'bg_subdir' => "backgrounds/",
			'defaultplaces_subdir' => "defaultplaces/",
			'popups_subdir' => "popups/",
			'locks_subdir' => "psycheLocks/",
		'music_dir' => "_test/test_install/resources/music/",
		'sounds_dir' => "_test/test_install/resources/sounds/",
		'voices_dir' => "voices/",
		'trialdata_dir' => "../trials/",
		'trialdata_backups_dir' => "../trials/backups/",
		'trialdata_deleted_dir' => "../trials/deleted/",
		'cache_dir' => "../trials/cache/",
		'js_dir' => "Javascript/",
		'css_dir' => "CSS/",
		'lang_dir' => "Languages/",
		
		// Game admins
		'admins' => array(
			'all' => array(1 /* Anonymous */, 2 /*TestAuthor*/),
			'fr' => array(),
			'en' => array(),
			'es' => array(),
			'zh' => array(),
			'de' => array()
		),
		
		// News forums categories
		'news_cat' => array(
			'fr' => 0,
			'en' => 0, // off: the news block crashes without a real phpBB
			'es' => 0,
			'de' => 0
		),

		// Forum topic of the website's case rules: none offline, which hides the checkbox
		'case_rules' => null,

		// Backup and archive management
		'backups_auto_max_num' => 5,
		'backups_auto_min_delay' => 300,
		'backups_man_max_num' => 5,
		'archives_min_size' => 16384,

		//Link to forum install
		'forum_path' => "../local/phpbb/",
	);
	
	// Use AAO's full asset library if it has been added in ../library.
	// Any of the three folders that is missing falls back to the samples above.
	static $library_checked = false;
	if(!$library_checked)
	{
		$library_checked = true;
		foreach(array('picture_dir' => 'images', 'music_dir' => 'music', 'sounds_dir' => 'sounds') as $key => $folder)
		{
			if(is_dir(__DIR__ . '/../library/' . $folder))
			{
				$conf[$key] = '../library/' . $folder . '/';
			}
		}
	}
	
	if($str == 'ALL')
	{
		switch($language)
		{
			case 'JS' :
				return json_encode($conf);
				break;
			
			default :
				return $conf;
				break;
		}
	}
	else
	{
		switch($language)
		{
			case 'JS' :
				return json_encode($conf[$str]);
				break;
			
			default :
				return $conf[$str];
				break;
		}
	}
}

?>
