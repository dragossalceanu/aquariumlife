<?php
/*
 * AquariumLife - formular de contact (înlocuiește formmail.php din 2016).
 * Compatibil PHP 7.4 / 8.x. Nu folosește funcții scoase (ereg), nu permite injecție de headere,
 * trimite text simplu (nu HTML) și are un câmp-capcană anti-spam ("website").
 */
declare(strict_types=1);

$TO   = 'office@aquariumlife.ro';
// Adresa "From" trebuie să existe pe domeniul site-ului (altfel mesajele ajung în spam).
// Creează în hosting o adresă noreply@aquariumlife.ro sau schimbă aici cu una existentă.
$FROM = 'noreply@aquariumlife.ro';

header('X-Content-Type-Options: nosniff');
$wantsJson = isset($_SERVER['HTTP_ACCEPT']) && strpos($_SERVER['HTTP_ACCEPT'], 'application/json') !== false;

function finish(bool $ok, string $error, bool $json, int $status = 200): void
{
	if ($json) {
		http_response_code($ok ? 200 : $status);
		header('Content-Type: application/json; charset=utf-8');
		echo json_encode(['ok' => $ok, 'error' => $error]);
	} elseif ($ok) {
		header('Location: contact.html?sent=1', true, 303);
	} else {
		http_response_code($status);
		header('Content-Type: text/html; charset=utf-8');
		echo '<!DOCTYPE html><meta charset="utf-8"><title>Eroare</title>'
			. '<p>' . htmlspecialchars($error, ENT_QUOTES, 'UTF-8') . '</p>'
			. '<p><a href="contact.html">Înapoi la pagina de contact</a></p>';
	}
	exit;
}

function field(string $key, int $max, bool $multiline = false): string
{
	$v = isset($_POST[$key]) && is_string($_POST[$key]) ? $_POST[$key] : '';
	$v = str_replace("\0", '', $v);
	if (!$multiline) {
		$v = preg_replace('/[\r\n\t]+/', ' ', $v) ?? '';
	} else {
		$v = str_replace("\r\n", "\n", $v);
	}
	$v = trim($v);
	return function_exists('mb_substr') ? mb_substr($v, 0, $max, 'UTF-8') : substr($v, 0, $max);
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
	finish(false, 'Metodă invalidă.', $wantsJson, 405);
}

// Capcană anti-spam: roboții completează câmpul ascuns. Răspundem "ok" fără să trimitem nimic.
if (field('website', 100) !== '') {
	finish(true, '', $wantsJson);
}

$name    = field('name', 50);
$email   = field('email', 100);
$phone   = field('phone', 10);
$message = field('message', 400, true);

$len = function (string $s): int { return function_exists('mb_strlen') ? mb_strlen($s, 'UTF-8') : strlen($s); };

if ($len($name) < 3)                                   finish(false, 'Numele este obligatoriu (minim 3 caractere).', $wantsJson, 422);
if ($len($email) < 6 || !filter_var($email, FILTER_VALIDATE_EMAIL)) finish(false, 'Adresa de email nu este validă.', $wantsJson, 422);
if (!preg_match('/^[0-9]{10}$/', $phone))     finish(false, 'Numărul de telefon trebuie să aibă 10 cifre.', $wantsJson, 422);
if ($len($message) < 10)                               finish(false, 'Mesajul este prea scurt (minim 10 caractere).', $wantsJson, 422);

$ip = $_SERVER['REMOTE_ADDR'] ?? '';
$body = "Nume: $name\nEmail: $email\nTelefon: $phone\nIP: $ip\n\nMesaj:\n$message\n";

$subject = '=?UTF-8?B?' . base64_encode('AquariumLife.ro - mesaj nou de la ' . $name) . '?=';
$headers = [
	'MIME-Version' => '1.0',
	'Content-Type' => 'text/plain; charset=UTF-8',
	'From'         => $FROM,
	'Reply-To'     => $email,   // validat mai sus, fără caractere de linie nouă
	'X-Mailer'     => 'AquariumLife-contact',
];

$sent = mail($TO, $subject, $body, $headers);

if (!$sent) {
	error_log('formmail.php: mail() a eșuat');
	finish(false, 'Mesajul nu a putut fi trimis. Vă rugăm să ne contactați telefonic.', $wantsJson, 500);
}
finish(true, '', $wantsJson);
