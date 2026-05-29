
const EVP_TOKEN_ADDRESS = "0x1e47862d642E90809E9C0ab21F84B3AE59f30c12";
const USDT_TOKEN_ADDRESS = "0x84F0CBa97a3444eB53E74d91218EAEB20C9eab8a";
const USDC_TOKEN_ADDRESS = "0xF23cFCbf03C80b880Dd34B404A73197695Ad6783";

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

const EVP_ABI = COMMON_ABI;
const USDT_ABI = COMMON_ABI;
const USDC_ABI = COMMON_ABI;
