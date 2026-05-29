<?php
/**
 * get_balance.php (No GMP/BCMath needed)
 * - Rotates across multiple BSC Testnet RPCs
 * - Short timeouts + retries
 */

header('Content-Type: application/json');

// Reliable public BSC Testnet RPCs
$RPCS = [
  "https://bsc-testnet-dataseed.bnbchain.org",   // Official
  "https://bsc-testnet.bnbchain.org",            // Official
  "https://bsc-prebsc-dataseed.bnbchain.org",    // Official
  "https://bsc-testnet-rpc.publicnode.com",      // PublicNode
  "https://bsctestapi.terminet.io/rpc",          // TermiNET
];

// Your tokens (testnet)
$TOKENS = [
  "EVP"  => "0x1e47862d642E90809E9C0ab21F84B3AE59f30c12",
  "USDT" => "0x84F0CBa97a3444eB53E74d91218EAEB20C9eab8a",
  "USDC" => "0xF23cFCbf03C80b880Dd34B404A73197695Ad6783",
];

// --- Input validation ---
$address = isset($_GET['address']) ? $_GET['address'] : null;
$token   = isset($_GET['token'])   ? strtoupper($_GET['token']) : null;

if (!$address || !$token || !isset($TOKENS[$token])) {
  http_response_code(400);
  echo json_encode(["error" => "Use ?address=0x...&token=EVP|USDT|USDC"]);
  exit;
}
if (!preg_match('/^0x[a-fA-F0-9]{40}$/', $address)) {
  http_response_code(400);
  echo json_encode(["error" => "Invalid address format"]);
  exit;
}

$tokenAddr = $TOKENS[$token];

// --- Helpers ---
function hexStrip0x($hex) {
  return (stripos($hex, '0x') === 0) ? substr($hex, 2) : $hex;
}
function leftPad64($hexNo0x) {
  return str_pad(strtolower($hexNo0x), 64, '0', STR_PAD_LEFT);
}

function rpcCallOnce($rpc, $method, $params, $timeout = 12) {
  $payload = json_encode([
    "jsonrpc" => "2.0", "id" => 1, "method" => $method, "params" => $params
  ]);
  $ch = curl_init($rpc);
  curl_setopt_array($ch, [
    CURLOPT_POST           => true,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER     => ['Content-Type: application/json','User-Agent: evp-balance/1.0'],
    CURLOPT_POSTFIELDS     => $payload,
    CURLOPT_CONNECTTIMEOUT => 5,            // connect fast
    CURLOPT_TIMEOUT        => $timeout,     // per-endpoint timeout
    CURLOPT_IPRESOLVE      => CURL_IPRESOLVE_V4,
    CURLOPT_HTTP_VERSION   => CURL_HTTP_VERSION_1_1,
  ]);
  $res = curl_exec($ch);
  if ($res === false) {
    throw new Exception("RPC network error: ".curl_error($ch));
  }
  $data = json_decode($res, true);
  if (isset($data['error'])) {
    throw new Exception("RPC error: ".$data['error']['message']);
  }
  return $data['result'];
}

function rpcCallWithFallback($rpcs, $method, $params) {
  $errors = [];
  $attempt = 0;
  foreach ($rpcs as $rpc) {
    $attempt++;
    try {
      // small increasing timeout per attempt
      $timeout = min(20, 8 + $attempt * 4);
      return rpcCallOnce($rpc, $method, $params, $timeout);
    } catch (Exception $e) {
      $errors[] = $rpc . " => " . $e->getMessage();
      usleep(200000 * $attempt); // backoff
      continue;
    }
  }
  throw new Exception("All RPCs failed: " . implode(" | ", $errors));
}

// --- ABI selectors ---
$SEL_BALANCEOF = "0x70a08231"; // balanceOf(address)
$SEL_DECIMALS  = "0x313ce567"; // decimals()

try {
  $addrNo0x = hexStrip0x($address);
  $dataBal  = $SEL_BALANCEOF . leftPad64($addrNo0x);
  $dataDec  = $SEL_DECIMALS;

  // Fallback calls
  $rawBalHex = rpcCallWithFallback($RPCS, "eth_call", [[ "to"=>$tokenAddr, "data"=>$dataBal ], "latest"]);
  $rawDecHex = rpcCallWithFallback($RPCS, "eth_call", [[ "to"=>$tokenAddr, "data"=>$dataDec ], "latest"]);

  echo json_encode([
    "network"      => "bsc-testnet",
    "address"      => strtolower($address),
    "token"        => $token,
    "tokenAddress" => $tokenAddr,
    "decimals"     => hexdec($rawDecHex),
    "rawHex"       => $rawBalHex
  ]);
} catch (Exception $e) {
  http_response_code(502);
  echo json_encode(["error" => $e->getMessage()]);
}