
<?php
$host = 'localhost';
$user = 'root';
$pass = '';
$dbname = 'eravittai';

$conn = new mysqli($host, $user, $pass, $dbname);
if ($conn->connect_error) {
    die("Connection failed: " . $conn->connect_error);
}

$data = json_decode(file_get_contents("php://input"), true);

$from = $conn->real_escape_string($data['from']);
$to = $conn->real_escape_string($data['to']);
$amount = $conn->real_escape_string($data['amount']);
$txHash = $conn->real_escape_string($data['txHash']);
$blockNumber = isset($data['blockNumber']) ? intval($data['blockNumber']) : null;
$gasUsed = isset($data['gasUsed']) ? intval($data['gasUsed']) : null;
$serverResponse = isset($data['serverResponse']) ? $data['serverResponse'] : null;

$sql = "INSERT INTO wallettowallet_response (sender_address, recipient_address, amount, tx_hash, block_number, gas_used,server_response)
        VALUES ('$from', '$to', '$amount', '$txHash', $blockNumber, $gasUsed,'$serverResponse')";

if ($conn->query($sql) === TRUE) {
    echo json_encode(["status" => "success"]);
} else {
    echo json_encode(["status" => "error", "message" => $conn->error]);
}

$conn->close();
?>
