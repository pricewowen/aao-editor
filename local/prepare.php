<?php
// Runs once at each start: creates the trial database on first use, then backs up all trials.
$root = dirname(__DIR__);
$trials = "$root/trials";
$keep = 20;

foreach (["$trials/backups", "$trials/deleted", "$root/backups"] as $dir) {
	if (!is_dir($dir) && !mkdir($dir, 0777, true)) {
		fwrite(STDERR, "Could not create $dir\n");
		exit(1);
	}
}
if (!file_exists("$trials/trials.sqlite")) {
	if (glob("$trials/*_*.txt")) {
		fwrite(STDERR, "trials.sqlite is missing but trial files exist. Restore it from the backups folder.\n");
		exit(1);
	}
	copy(__DIR__ . '/empty-trials.sqlite', "$trials/trials.sqlite") || exit(1);
}

// An empty or damaged database must not be used or backed up.
try {
	$db = new SQLite3("$trials/trials.sqlite", SQLITE3_OPEN_READWRITE);
	$db->enableExceptions(true);
	$db->busyTimeout(5000);
	$db->querySingle('SELECT COUNT(*) FROM phpbb_users');
	$db->querySingle('SELECT COUNT(*) FROM liste_proces');
	$intact = $db->querySingle('PRAGMA quick_check') === 'ok';
	$db->close();
} catch (Exception $e) {
	$intact = false;
}
if (!$intact) {
	fwrite(STDERR, "trials\\trials.sqlite is empty or damaged, so the editor did not start.\n"
		. "Copy the files of the newest folder in backups into trials, then start again.\n");
	exit(1);
}

// Files of imported cases can be large but never change, so one copy is kept for all backups.
// A folder that still has its import.log belongs to an import that did not finish.
foreach (glob("$trials/files/*", GLOB_ONLYDIR) as $folder) {
	$target = "$root/backups/files/" . basename($folder);
	if (is_dir($target) || file_exists("$folder/import.log")) {
		continue;
	}
	$part = "$target.part"; // Renamed once complete
	$done = is_dir($part) || mkdir($part, 0777, true);
	foreach (glob("$folder/*") as $file) {
		$done = $done && copy($file, "$part/" . basename($file));
	}
	if (!$done || !rename($part, $target)) {
		fwrite(STDERR, "Could not back up the imported files in $folder. Is the disk full?\n");
	}
}

$files = array_merge(["$trials/trials.sqlite"], glob("$trials/*.txt"));
$fingerprint = md5(implode('', array_map(fn($f) => basename($f) . md5_file($f), $files)));
$existing = glob("$root/backups/[0-9]*_[0-9]*", GLOB_ONLYDIR);
sort($existing);
$last = end($existing);
if (count($files) === 1 || ($last && @file_get_contents("$last/fingerprint") === $fingerprint)) {
	exit(0); // nothing new to back up
}
$target = "$root/backups/" . date('Y-m-d_His');
mkdir($target) || exit(1);
foreach ($files as $file) {
	if (!copy($file, $target . '/' . basename($file))) {
		fwrite(STDERR, "Backup failed for $file\n");
		exit(1);
	}
}
file_put_contents("$target/fingerprint", $fingerprint);
echo "Backed up your trials to backups\\" . basename($target) . "\n";

$existing[] = $target;
foreach (array_slice($existing, 0, max(0, count($existing) - $keep)) as $old) {
	array_map('unlink', glob("$old/*"));
	rmdir($old);
}
