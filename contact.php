<?php
/**
 * Contact form handler (POST /contact.php).
 *
 * The site is static; this one file runs on the web server (PHP on Plesk)
 * and mails the message with PHP's mail(), through the server's own mail
 * service. No password lives here. It answers JSON in the shape the form's
 * script expects: {"success": true} or {"success": false, "errors": {...}}.
 */

const MAIL_TO = 'support@ecomdigitalstudio.com';
const MAIL_FROM = 'support@ecomdigitalstudio.com';
const FROM_NAME = 'Ecom Digital Studio';

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

function reply(array $body, int $status = 200): void
{
    http_response_code($status);
    echo json_encode($body, JSON_UNESCAPED_UNICODE);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    reply(['success' => false, 'errors' => ['form' => ['Method not allowed.']]], 405);
}

// Only the site's own pages may post here.
$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$host = $_SERVER['HTTP_HOST'] ?? '';
if ($origin !== '' && parse_url($origin, PHP_URL_HOST) !== $host) {
    reply(['success' => false, 'errors' => ['form' => ['Forbidden.']]], 403);
}

// A single line: no line breaks, so nothing can be added to the headers.
function field(string $name, int $max): string
{
    $value = trim((string) ($_POST[$name] ?? ''));
    $value = preg_replace('/[\r\n\t]+/', ' ', $value);
    return mb_substr($value, 0, $max);
}

$name = field('name', 100);
$email = field('email', 254);
$subject = field('subject', 200);
$message = mb_substr(trim((string) ($_POST['message'] ?? '')), 0, 5000);

// Honeypot: a bot filled in the hidden field. Pretend success.
if (trim((string) ($_POST['honeypot'] ?? '')) !== '') {
    reply(['success' => true]);
}

$errors = [];
if (mb_strlen($name) < 2) {
    $errors['name'] = ['Please enter your name.'];
}
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    $errors['email'] = ['Please enter a valid email address.'];
}
if (mb_strlen($message) < 10) {
    $errors['message'] = ['Your message should be at least 10 characters.'];
}
if ($errors) {
    reply(['success' => false, 'errors' => $errors], 400);
}

// A simple brake: one message per 30 seconds per visitor address.
$ip = $_SERVER['REMOTE_ADDR'] ?? 'unknown';
$stamp = sys_get_temp_dir() . '/eds-contact-' . md5($ip);
if (is_file($stamp) && time() - filemtime($stamp) < 30) {
    reply(['success' => false, 'errors' => ['form' => ['Please wait a moment before sending another message.']]], 429);
}
@touch($stamp);

$encode = fn(string $s) => '=?UTF-8?B?' . base64_encode($s) . '?=';
$mailSubject = $subject !== '' ? $subject : "$name — via the contact page";
$body = "From: $name <$email>\nVia: ecomdigitalstudio.com contact page\n\n$message\n";

$headers = implode("\r\n", [
    'From: ' . $encode(FROM_NAME) . ' <' . MAIL_FROM . '>',
    'Reply-To: ' . $encode($name) . ' <' . $email . '>',
    'MIME-Version: 1.0',
    'Content-Type: text/plain; charset=UTF-8',
    'Content-Transfer-Encoding: 8bit',
]);

$sent = mail(MAIL_TO, $encode($mailSubject), $body, $headers, '-f' . MAIL_FROM);

if (!$sent) {
    error_log('contact.php: mail() failed');
    reply(['success' => false, 'errors' => ['form' => ['An unexpected error occurred. Please email us at ' . MAIL_TO . '.']]], 500);
}

reply(['success' => true]);
