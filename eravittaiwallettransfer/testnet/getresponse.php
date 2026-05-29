<?php
header('Content-Type: application/json; charset=utf-8');
// If you need to call this from other origins, uncomment the next line:
// header('Access-Control-Allow-Origin: *');

$host = 'localhost';
$user = 'u785492143_uJDmf';
$pass = 'Hg7m5hHjJ3';
$dbname = 'u785492143_jbQm8';

$conn = new mysqli($host, $user, $pass, $dbname);
if ($conn->connect_error) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => "DB connection failed"]);
    exit;
}

$raw = file_get_contents("php://input");
$data = json_decode($raw, true);

// Basic validation
if (!is_array($data)) {
    http_response_code(400);
    echo json_encode(["status" => "error", "message" => "Invalid JSON"]);
    exit;
}

// Extract fields (keep your existing column layout)
$from        = isset($data['from']) ? $data['from'] : null;
$to          = isset($data['to']) ? $data['to'] : null;
$amount      = isset($data['amount']) ? (string)$data['amount'] : null; // store as string
$txHash      = isset($data['txHash']) ? $data['txHash'] : null;
// Some chains/providers return both blockHash and blockNumber; your table only stores block_number.
$blockNumber = isset($data['blockNumber']) ? (int)$data['blockNumber'] : null;
$gasUsed     = isset($data['gasUsed']) ? (int)$data['gasUsed'] : null;

// Store the entire receipt cleanly as JSON text
$serverResponseJson = null;
if (isset($data['serverResponse'])) {
    // ensure it is valid JSON text
    $serverResponseJson = json_encode(
        $data['serverResponse'],
        JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES
    );
}

// Prepare insert
$sql = "INSERT INTO wal_wallettowallet_response
  (sender_address, recipient_address, amount, tx_hash, block_number, gas_used, server_response)
  VALUES (?, ?, ?, ?, ?, ?, ?)";

$stmt = $conn->prepare($sql);
if (!$stmt) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => $conn->error]);
    exit;
}

// Bind params: s s s s i i s
// Note: passing NULL for integers is OK; MySQL will store NULL.
$stmt->bind_param(
    "ssssiss",
    $from,
    $to,
    $amount,
    $txHash,
    $blockNumber,
    $gasUsed,
    $serverResponseJson
);

$ok = $stmt->execute();

if ($ok) {
    echo json_encode(["status" => "success", "id" => $stmt->insert_id]);
} else {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => $stmt->error]);
}

$stmt->close();
$conn->close();
