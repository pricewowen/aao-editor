<?php
// Runs before every request to PHP's built-in web server.
// There is no real login, so only this computer, using pages from this server, may use it.
$host = $_SERVER['HTTP_HOST'] ?? '';
$own = ['127.0.0.1:' . $_SERVER['SERVER_PORT'], 'localhost:' . $_SERVER['SERVER_PORT']];
$from = $_SERVER['HTTP_SEC_FETCH_SITE'] ?? 'none';
$path = rawurldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?? '/');
$writes = preg_match('#/(db_op|save|settings|import)\.php#i', $path) === 1;

if (!in_array($host, $own, true) || ($writes && !in_array($from, ['same-origin', 'none'], true))) {
	http_response_code(403);
	exit('Blocked: this request did not come from the offline editor.');
}
// Only scripts from this server may run. Images and music from other sites still load.
header("Content-Security-Policy: script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; worker-src 'self' blob:; frame-ancestors 'self'");

// The trial manager is the home page.
if ($path === '/') {
	header('Location: /manager.php');
	exit;
}
// Pages added by the offline version.
if (in_array($path, ['/export.php', '/export_player.php', '/import.php', '/settings.php'], true)) {
	chdir(dirname(__DIR__) . '/app');
	require __DIR__ . $path;
	exit;
}
// AAO's default assets are in library/, outside the served folder. Only images and MP3s are served.
if (strpos($path, '/library/') === 0) {
	$types = ['gif' => 'image/gif', 'png' => 'image/png', 'jpg' => 'image/jpeg', 'mp3' => 'audio/mpeg'];
	$type = $types[strtolower(pathinfo($path, PATHINFO_EXTENSION))] ?? null;
	$library = realpath(dirname(__DIR__) . '/library');
	$file = strpos($path, "\0") === false ? realpath(dirname(__DIR__) . $path) : false;
	if (!$type || !$library || !$file || !is_file($file) || strpos($file, $library . DIRECTORY_SEPARATOR) !== 0) {
		http_response_code(404);
		exit('Not found');
	}
	header('Content-Type: ' . $type);
	header('Content-Length: ' . filesize($file));
	readfile($file);
	exit;
}
// Files kept from imported cases. Scripts inside an SVG picture are blocked.
if (preg_match('#^/files/([0-9a-f]{8}/[A-Za-z0-9_][A-Za-z0-9._-]*\.(\w+))$#D', $path, $match)) {
	$types = ['gif' => 'image/gif', 'png' => 'image/png', 'jpg' => 'image/jpeg', 'jpeg' => 'image/jpeg',
		'webp' => 'image/webp', 'bmp' => 'image/bmp', 'svg' => 'image/svg+xml', 'mp3' => 'audio/mpeg',
		'wav' => 'audio/wav', 'ogg' => 'audio/ogg', 'opus' => 'audio/ogg', 'm4a' => 'audio/mp4'];
	$type = $types[strtolower($match[2])] ?? null;
	$file = dirname(__DIR__) . '/trials/files/' . $match[1];
	if (!$type || !is_file($file)) {
		http_response_code(404);
		exit('Not found');
	}
	header("Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; img-src data:; sandbox");
	header('X-Content-Type-Options: nosniff');
	header('Content-Type: ' . $type);
	header('Content-Length: ' . filesize($file));
	readfile($file);
	exit;
}
// PHP's server would answer with the home page in place of a missing file.
if (!is_file($_SERVER['DOCUMENT_ROOT'] . $path)) {
	http_response_code(404);
	exit('Not found');
}
// PHP's server cannot switch to a folder with an accent in its path on Windows, so do it here for every page.
if (substr($path, -4) === '.php') {
	$page = dirname(__DIR__) . '/app' . $path;
	unset($host, $own, $from, $path, $writes, $match);
	chdir(dirname($page));
	require $page;
	exit;
}
return false;
