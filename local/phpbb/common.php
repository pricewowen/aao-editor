<?php

define('USERS_TABLE', 'phpbb_users');

define('ANONYMOUS', 1);
define('USER_NORMAL', 2);
define('USER_FOUNDER', 3);

class user
{
	public $data = array(
		'user_lang' => 'en',
		'user_id' => 2,
		'session_id' => 'mock_session_id',
		'username' => 'TestUser',
		);

	public $lang = array(
		'LOGOUT_USER' => 'Logout (disabled)'
	);
	
	public function session_begin()
	{
		return true;
	}

	public function setup()
	{
		return true;
	}

	public function add_lang($lang_file)
	{
		return true;
	}

	public function __get($field_name)
	{
		return $this->data[$field_name];
	}
}

$user = new user();

class auth
{
	public function acl($sth)
	{
		return true;
	}
}

$auth = new auth();

class db
{
	private $db_file;
	
	function __construct($db_file_path)
	{
		$this->db_file = new SQLite3($db_file_path, SQLITE3_OPEN_READWRITE | SQLITE3_OPEN_CREATE);
		// OneDrive or antivirus can hold the file for a moment: wait instead of failing.
		$this->db_file->busyTimeout(5000);
		// MySQL function used to order the trials of a series: position in a list, starting at 1, or 0
		$this->db_file->createFunction('FIND_IN_SET', function($value, $list) {
			$position = array_search((string) $value, explode(',', $list), true);
			return $position === false ? 0 : $position + 1;
		}, 2);
	}
	
	public function sql_query($query)
	{
		if($res = @$this->db_file->query($query))
		{
			return $res;
		}
		else
		{
			http_response_code(500);
			die('The trial database (trials/trials.sqlite) could not be read or changed: ' . htmlspecialchars($this->db_file->lastErrorMsg())
				. '. If this keeps happening, close the editor and copy the files of the newest folder in backups into trials.');
		}
	}
	
	public function sql_fetchrow($res)
	{
		return $res->fetchArray(SQLITE3_ASSOC);
	}

	public function sql_escape($txt)
	{
		return SQLite3::escapeString($txt);
	}
}

$db = new db(__DIR__ . '/../../trials/trials.sqlite');

?>
