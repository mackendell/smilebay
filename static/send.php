<?php
// Booking forms for the three SmileBay sites. Emails the answers to the right clinic. Nothing is stored except a
// scrambled visitor address for ten minutes, which stops one person from sending a flood of messages.
declare(strict_types=1);

const INBOX = [
    'main'       => ['SmileBay Dental', 'enquiry@smilebaydental.com'],
    'signature'  => ['SmileBay Signature', 'enquiry@smilebayimplantcentre.com'],
    'specialist' => ['SmileBay Specialist', 'enquiry@smilebayspecialist.com'],
];
const FROM = 'website@smilebaydental.com'; // must be an address on a domain in this hosting account
const FIELDS = ['branch' => 'Branch', 'name' => 'Name', 'phone' => 'Phone', 'need' => 'Needs', 'when' => 'Preferred time', 'country' => 'Visiting from', 'msg' => 'Message'];

function finish(int $code, string $text): never
{
    http_response_code($code);
    if (str_contains($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json')) {
        header('Content-Type: application/json');
        echo json_encode(['ok' => $code === 200, 'text' => $text]);
    } else {
        header('Content-Type: text/html; charset=utf-8');
        echo '<!doctype html><meta name="viewport" content="width=device-width"><title>SmileBay</title><p style="font:18px/1.6 sans-serif;max-width:34em;margin:15vh auto;padding:0 20px">' . htmlspecialchars($text) . ' <a href="/">Back to the website</a></p>';
    }
    exit;
}

header('X-Robots-Tag: noindex');
header('Cache-Control: no-store');
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') { header('Allow: POST'); finish(405, 'Please use the booking form.'); }
$from = parse_url($_SERVER['HTTP_ORIGIN'] ?? '', PHP_URL_HOST);
if ($from && strcasecmp($from, (string) parse_url('http://' . ($_SERVER['HTTP_HOST'] ?? ''), PHP_URL_HOST)) !== 0) finish(403, 'Please use the booking form.');

$get = fn(string $k): string => is_string($_POST[$k] ?? null) ? trim($_POST[$k]) : '';
if ($get('website') !== '') finish(200, 'Thank you.'); // a hidden box that only robots fill in
$site = INBOX[$get('site')] ?? null;
if (!$site) finish(400, 'Please use the booking form.');

$line = [];
foreach (FIELDS as $key => $label) {
    $v = $get($key);
    if (!mb_check_encoding($v, 'UTF-8')) finish(422, 'Please check your answers and try again.');
    $v = $key === 'msg' ? str_replace("\r", '', $v) : preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $v);
    if (mb_strlen($v) > ($key === 'msg' ? 3000 : 150)) finish(422, 'One of your answers is too long.');
    if ($v !== '') $line[$key] = "$label: $v";
}
$phone = $get('phone');
$digits = preg_replace('/\D/', '', $phone);
if (!isset($line['name'])) finish(422, 'Please enter your name.');
if (strlen($digits) < 7 || strlen($digits) > 16) finish(422, 'Please check your phone number.');

$file = sys_get_temp_dir() . '/sb-' . hash('sha256', ($_SERVER['REMOTE_ADDR'] ?? '') . __FILE__);
$recent = array_filter(array_map('intval', @file($file) ?: []), fn($t) => $t > time() - 600);
if (count($recent) >= 5) finish(429, 'You have sent several requests already. Please call us instead.');

$name = preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $get('name'));
$subject = 'Appointment request: ' . $name . ($get('branch') !== '' ? ' (' . preg_replace('/[\x00-\x1F\x7F]+/u', ' ', $get('branch')) . ')' : '');
$body = "New request from the {$site[0]} website\n\n" . implode("\n", $line) . "\n\nPlease call or WhatsApp the patient to confirm. Replying to this email does not reach them.\n";
$head = ['From' => mb_encode_mimeheader($site[0] . ' website', 'UTF-8') . ' <' . FROM . '>', 'MIME-Version' => '1.0', 'Content-Type' => 'text/plain; charset=utf-8', 'Content-Transfer-Encoding' => 'base64'];
if (!mail($site[1], mb_encode_mimeheader($subject, 'UTF-8'), chunk_split(base64_encode($body)), $head, '-f' . FROM)) finish(502, 'We could not send your request.');

@file_put_contents($file, implode("\n", [...$recent, time()]), LOCK_EX);
finish(200, 'Thank you. We have your request.');
