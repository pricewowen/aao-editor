<?php
// Runs before every request to PHP's built-in web server.
// There is no real login, so only this computer, using pages from this server, may use it.
$host = $_SERVER['HTTP_HOST'] ?? '';
$own = ['127.0.0.1:' . $_SERVER['SERVER_PORT'], 'localhost:' . $_SERVER['SERVER_PORT']];
$from = $_SERVER['HTTP_SEC_FETCH_SITE'] ?? 'none';
$path = rawurldecode(parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH) ?? '/');
$writes = preg_match('#/(db_op|save|update_v5_to_v6)\.php#i', $path) === 1;

if (!in_array($host, $own, true) || ($writes && !in_array($from, ['same-origin', 'none'], true))) {
	http_response_code(403);
	exit('Blocked: this request did not come from the offline editor.');
}
// Block the site's ad and analytics scripts. Images and music from other sites still load.
header("Content-Security-Policy: script-src 'self' 'unsafe-inline' 'unsafe-eval' blob:; worker-src 'self' blob:; frame-ancestors 'self'");

// The site's home and search pages are not used offline.
if (in_array($path, ['/', '/index.php', '/search.php'], true)) {
	header('Location: /manager.php');
	exit;
}
return false;
