<?php
/**
 * get_balance.php
 * Supports tokens (EVP/USDT/USDC) and native BNB/tBNB.
 * No GMP/BCMath required; frontend formats with JS BigInt.
 */
header('Content-Type: application/json');

$RPCS = [
  'mainnet' => [
    "https://bsc-dataseed1.bnbchain.org",
    "https://bsc-dataseed2.bnbchain.org",
    "https://bsc-rpc.publicnode.com",
    "https://bsc-dataseed1.defibit.io",
    "https://1rpc.io/bnb",
  ],
  'testnet' => [
    "https://bsc-testnet-dataseed.bnbchain.org",
    "https://bsc-testnet.bnbchain.org",
    "https://bsc-prebsc-dataseed.bnbchain.org",
    "https://bsc-testnet-rpc.publicnode.com",
    "https://bsctestapi.terminet.io/rpc",
  ],
];

$TOKENS = [
  'mainnet' => [
    'EVP'  => "0x0c3BC10B23F3C04C5055e339fe78bd171fF9729A",
    'USDC' => "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d",
    'USDT' => "0x55d398326f99059fF775485246999027B3197955",
  ],
  'testnet' => [
    'EVP'  => "0x1e47862d642E90809E9C0ab21F84B3AE59f30c12",
    'USDC' => "0xF23cFCbf03C80b880Dd34B404A73197695Ad6783",
    'USDT' => "0x84F0CBa97a3444eB53E74d91218EAEB20C9eab8a",
  ],
];

$address = isset($_GET['address']) ? $_GET['address'] : null;
$token   = isset($_GET['token']) ? strtoupper($_GET['token']) : null;
$netIn   = isset($_GET['net'])   ? strtolower($_GET['net'])   : 'mainnet';
$net     = in_array($netIn, ['mainnet','testnet']) ? $netIn : 'mainnet';

if (!$address || !$token) {
  http_response_code(400);
  echo json_encode(["error" => "Use ?address=0x...&token=BNB|EVP|USDT|USDC&net=mainnet|testnet"]);
  exit;
}
if (!preg_match('/^0x[a-fA-F0-9]{40}$/', $address)) {
  http_response_code(400);
  echo json_encode(["error" => "Invalid address format"]);
  exit;
}

function rpcCallOnce($rpc, $method, $params, $timeout = 12) {
  $payload = json_encode([
    "jsonrpc" => "2.0",
    "id"      => 1,
    "method"  => $method,
    "params"  => $params
  ]);
  $ch = curl_init($rpc);
  curl_setopt_array($ch, [
    CURLOPT_POST           => true,
    CURLOPT_RETURNTRANSFER => true,
    CURLOPT_HTTPHEADER     => ['Content-Type: application/json','User-Agent: evp-balance/1.2'],
    CURLOPT_POSTFIELDS     => $payload,
    CURLOPT_CONNECTTIMEOUT => 5,
    CURLOPT_TIMEOUT        => $timeout,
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
      $timeout = min(20, 8 + $attempt * 4);
      return rpcCallOnce($rpc, $method, $params, $timeout);
    } catch (Exception $e) {
      $errors[] = $rpc . " => " . $e->getMessage();
      usleep(200000 * $attempt);
      continue;
    }
  }
  throw new Exception("All RPCs failed: " . implode(" | ", $errors));
}

function hexStrip0x($hex) {
  return (stripos($hex, '0x') === 0) ? substr($hex, 2) : $hex;
}
function leftPad64($hexNo0x) {
  return str_pad(strtolower($hexNo0x), 64, '0', STR_PAD_LEFT);
}

$SEL_BALANCEOF = "0x70a08231"; // balanceOf(address)
$SEL_DECIMALS  = "0x313ce567"; // decimals()

try {
  if ($token === 'BNB') {
    // Native coin balance: eth_getBalance
    $rawHex = rpcCallWithFallback($RPCS[$net], "eth_getBalance", [$address, "latest"]);
    echo json_encode([
      "network"      => $net === 'mainnet' ? 'bsc-mainnet' : 'bsc-testnet',
      "address"      => strtolower($address),
      "token"        => "BNB",
      "tokenAddress" => null,
      "decimals"     => 18,
      "rawHex"       => $rawHex
    ]);
    exit;
  }

  // ERC-20 path
  global $TOKENS;
  if (!isset($TOKENS[$net][$token])) {
    http_response_code(400);
    echo json_encode(["error" => "Unknown token for selected network"]);
    exit;
  }
  $tokenAddr = $TOKENS[$net][$token];
  $addrNo0x  = hexStrip0x($address);
  $dataBal   = $SEL_BALANCEOF . leftPad64($addrNo0x);
  $dataDec   = $SEL_DECIMALS;

  $rawBalHex = rpcCallWithFallback($RPCS[$net], "eth_call", [[ "to"=>$tokenAddr, "data"=>$dataBal ], "latest"]);
  $rawDecHex = rpcCallWithFallback($RPCS[$net], "eth_call", [[ "to"=>$tokenAddr, "data"=>$dataDec ], "latest"]);

  echo json_encode([
    "network"      => $net === 'mainnet' ? 'bsc-mainnet' : 'bsc-testnet',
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
