// Builds dist/contact.php, the form handler for PHP web hosting, from src/site.ts and the form
// texts, so the recipient and the messages are written down only once.
import type { APIRoute } from "astro";
import { LIMITS } from "../form-limits";
import { DEFAULT_LOCALE, LOCALES, TEXTS, pathOf } from "../locales";
import { SITE } from "../site";

function php(value: string): string {
  return `'${value.replace(/\\/g, "\\\\").replace(/'/g, "\\'")}'`;
}

function phpMap(entries: Record<string, string | number>): string {
  const pairs = Object.entries(entries).map(([key, value]) => `${php(key)} => ${typeof value === "number" ? value : php(value)}`);
  return `[${pairs.join(", ")}]`;
}

// The page of its own that contact.php answers with when the browser posted the form without JavaScript: its
// texts in every language, and where "back" leads.
const replies = LOCALES.map((locale) => {
  const { form, client } = TEXTS[locale];
  const { sent, unverified, failed, busy } = client.form;
  const backHref = `${pathOf("home", locale)}#contact`;
  return `${php(locale)} => ${phpMap({ sent, invalid: form.invalid, unverified, failed, busy, back: form.back, backHref })}`;
});
// The bot checks above are values a caller controls, so sending is also capped on the server: per visitor in a
// short window, and for everyone together per day.
const RATE = { visitorWindowSeconds: 600, visitorMax: 3, dayMax: 30 };

const source = `<?php
// Contact form handler for ${SITE.url}.
// Generated from src/pages/contact.php.ts at build time; edit that file, not this one.
declare(strict_types=1);

// Warnings go to the server's error log, never into the reply: the page reads the reply as JSON.
ini_set('display_errors', '0');

const RECIPIENT = ${php(SITE.email)};
const SENDER = ${php(SITE.formSender)};
const SITE_NAME = ${php(SITE.name)};
const MIN_FILL_SECONDS = 3;
const LIMITS = ${phpMap(LIMITS)};
const DEFAULT_LANG = ${php(DEFAULT_LOCALE)};
const TEXT = [${replies.join(", ")}];
const RATE = ${phpMap(RATE)};
// Outside the web folder, so it is never served and a deploy does not replace it.
const RATE_DIR = __DIR__ . '/../contact-limits';

function field(string $key): string
{
    $value = $_POST[$key] ?? '';
    return is_string($value) ? trim($value) : '';
}

// Removes line breaks and other control characters, so a value cannot add mail headers.
function one_line(string $value): string
{
    return trim((string) preg_replace('/[\\x00-\\x1F\\x7F]+/u', ' ', $value));
}

// Records one send for this visitor, unless the visitor or the day is over its limit. Visitors are kept only as a
// hash of their address, for one day. When the record cannot be kept, nothing is sent: an open door is worse.
function within_rate(): bool
{
    if (!is_dir(RATE_DIR) && !mkdir(RATE_DIR, 0700, true) && !is_dir(RATE_DIR)) {
        error_log('contact.php: cannot create ' . RATE_DIR);
        return false;
    }
    $handle = fopen(RATE_DIR . '/sent.json', 'c+');
    if ($handle === false) {
        error_log('contact.php: cannot open the send record');
        return false;
    }
    try {
        if (!flock($handle, LOCK_EX)) {
            error_log('contact.php: cannot lock the send record');
            return false;
        }
        $now = time();
        $visitor = hash('sha256', (string) ($_SERVER['REMOTE_ADDR'] ?? ''));
        $saved = json_decode((string) stream_get_contents($handle), true);
        $sends = array_values(array_filter(is_array($saved) ? $saved : [], static function ($send) use ($now): bool {
            return is_array($send) && is_int($send[0] ?? null) && is_string($send[1] ?? null) && $send[0] > $now - 86400;
        }));
        $byVisitor = array_filter($sends, static function (array $send) use ($now, $visitor): bool {
            return $send[1] === $visitor && $send[0] > $now - RATE['visitorWindowSeconds'];
        });
        if (count($byVisitor) >= RATE['visitorMax'] || count($sends) >= RATE['dayMax']) {
            return false;
        }
        $sends[] = [$now, $visitor];
        if (!ftruncate($handle, 0) || !rewind($handle) || fwrite($handle, (string) json_encode($sends)) === false) {
            error_log('contact.php: cannot write the send record');
            return false;
        }
        fflush($handle);
        return true;
    } finally {
        flock($handle, LOCK_UN);
        fclose($handle);
    }
}

function respond(string $code, int $status): void
{
    http_response_code($status);
    if (strpos($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json') !== false) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['ok' => $code === 'sent', 'code' => $code]);
        exit;
    }
    // Without JavaScript the browser posted the form itself: answer with a short page.
    header('Content-Type: text/html; charset=utf-8');
    // The page says which of its languages it is in; anything else gets the default one.
    $lang = array_key_exists(field('lang'), TEXT) ? field('lang') : DEFAULT_LANG;
    $text = TEXT[$lang];
    $message = htmlspecialchars($text[$code] ?? $text['failed'], ENT_QUOTES, 'UTF-8');
    $title = htmlspecialchars(SITE_NAME, ENT_QUOTES, 'UTF-8');
    $mail = htmlspecialchars(RECIPIENT, ENT_QUOTES, 'UTF-8');
    $back = htmlspecialchars($text['back'], ENT_QUOTES, 'UTF-8');
    $backHref = htmlspecialchars($text['backHref'], ENT_QUOTES, 'UTF-8');
    $direct = $code === 'sent' ? '' : '<p><a href="mailto:' . $mail . '" style="color:inherit">' . $mail . '</a></p>';
    echo '<!doctype html><html lang="' . $lang . '"><head><meta charset="utf-8">'
        . '<meta name="viewport" content="width=device-width, initial-scale=1"><title>' . $title . '</title></head>'
        . '<body style="margin:0;min-height:100vh;display:grid;place-content:center;gap:1rem;padding:2rem;'
        . 'background:#ffd84d;color:#0e2440;font:18px/1.6 system-ui,sans-serif;text-align:center">'
        . '<p>' . $message . '</p>' . $direct . '<p><a href="' . $backHref . '" style="color:inherit">' . $back . '</a></p></body></html>';
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    respond('method', 405);
}
// People leave the hidden field empty; a bot that fills it gets a success answer and nothing is sent.
if (field('website') !== '') {
    respond('sent', 200);
}
// The page's script reports how long the form was open. Without it (a bot, or a browser
// without JavaScript) or when it is instant, nothing is sent; the reply offers the e-mail address.
$elapsed = field('elapsed');
if (!ctype_digit($elapsed) || (int) $elapsed < MIN_FILL_SECONDS) {
    respond('unverified', 400);
}

$name = one_line(field('name'));
$email = one_line(field('email'));
$message = str_replace(["\\r\\n", "\\r"], "\\n", field('message'));
foreach (['name' => $name, 'email' => $email, 'message' => $message] as $key => $value) {
    if ($value === '' || mb_strlen($value, 'UTF-8') > LIMITS[$key]) {
        respond('invalid', 400);
    }
}
// What the visitor picked under "Build your solution", and the software they have now. Both may be empty.
$plan = one_line(field('plan'));
$old = one_line(field('old'));
foreach (['plan' => $plan, 'old' => $old] as $key => $value) {
    if (mb_strlen($value, 'UTF-8') > LIMITS[$key]) {
        respond('invalid', 400);
    }
}
if (filter_var($email, FILTER_VALIDATE_EMAIL) === false) {
    respond('invalid', 400);
}

$headers = [
    'From' => '"' . SITE_NAME . ' website" <' . SENDER . '>',
    'Reply-To' => $email,
    'MIME-Version' => '1.0',
    'Content-Type' => 'text/plain; charset=UTF-8',
    'Content-Transfer-Encoding' => '8bit',
];
$subject = '=?UTF-8?B?' . base64_encode('Website message from ' . $name) . '?=';
$body = "Name: {$name}\\nE-mail: {$email}\\n"
    . ($plan === '' ? '' : "Picked: {$plan}\\n")
    . ($old === '' ? '' : "Software now: {$old}\\n")
    . "\\n{$message}\\n";

if (!within_rate()) {
    respond('busy', 429);
}
$sent = mail(RECIPIENT, $subject, $body, $headers, '-f' . SENDER);
respond($sent ? 'sent' : 'failed', $sent ? 200 : 500);
`;

export const GET: APIRoute = () => new Response(source, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
