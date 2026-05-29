// === BSC MAINNET ADDRESSES ===
const EVP_TOKEN_ADDRESS  = "0x0c3BC10B23F3C04C5055e339fe78bd171fF9729A";
const USDT_TOKEN_ADDRESS = "0x55d398326f99059fF775485246999027B3197955";
const USDC_TOKEN_ADDRESS = "0x8ac76a51cc950d9822d68b83fe1ad97b32cd580d";

// Minimal ERC20 ABI used by this app
const COMMON_ABI = [
  {
    "constant": false,
    "inputs": [
      { "name": "_to", "type": "address" },
      { "name": "_value", "type": "uint256" }
    ],
    "name": "transfer",
    "outputs": [{ "name": "", "type": "bool" }],
    "type": "function"
  },
  {
    "constant": true,
    "inputs": [],
    "name": "decimals",
    "outputs": [{ "name": "", "type": "uint8" }],
    "type": "function"
  }
];

// Aliases to keep your old code simple
const EVP_ABI  = COMMON_ABI;
const USDT_ABI = COMMON_ABI;
const USDC_ABI = COMMON_ABI;
