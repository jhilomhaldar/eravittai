(function (window) {
  'use strict';

  if (typeof window.CONFIG === 'undefined') {
    throw new Error('CONFIG is not loaded. Please load asset/js/config.js before contracts.js');
  }

  var TOKENSALE_ABI = [
    {
      "inputs": [],
      "name": "buyWithBNB",
      "outputs": [],
      "stateMutability": "payable",
      "type": "function"
    },
    {
      "inputs": [
        { "internalType": "uint256", "name": "amount", "type": "uint256" }
      ],
      "name": "buyWithUSDT",
      "outputs": [],
      "stateMutability": "nonpayable",
      "type": "function"
    },
    {
      "inputs": [
        { "internalType": "uint256", "name": "amount", "type": "uint256" }
      ],
      "name": "buyWithUSDC",
      "outputs": [],
      "stateMutability": "nonpayable",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "getCurrentPrice",
      "outputs": [
        { "internalType": "uint256", "name": "", "type": "uint256" }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "getCurrentStage",
      "outputs": [
        { "internalType": "string", "name": "", "type": "string" }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [
        { "internalType": "uint8", "name": "", "type": "uint8" }
      ],
      "name": "getStageDetails",
      "outputs": [
        { "internalType": "uint256", "name": "", "type": "uint256" },
        { "internalType": "uint256", "name": "", "type": "uint256" },
        { "internalType": "uint256", "name": "", "type": "uint256" }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [
        { "internalType": "uint256", "name": "amount", "type": "uint256" },
        { "internalType": "string", "name": "currency", "type": "string" }
      ],
      "name": "getUserTokenEstimate",
      "outputs": [
        { "internalType": "uint256", "name": "", "type": "uint256" }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "isSalePaused",
      "outputs": [
        { "internalType": "bool", "name": "", "type": "bool" }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "currentStage",
      "outputs": [
        { "internalType": "uint8", "name": "", "type": "uint8" }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "tokensSold",
      "outputs": [
        { "internalType": "uint256", "name": "", "type": "uint256" }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [
        { "internalType": "uint8", "name": "", "type": "uint8" }
      ],
      "name": "stageCaps",
      "outputs": [
        { "internalType": "uint256", "name": "", "type": "uint256" }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [
        { "internalType": "uint8", "name": "", "type": "uint8" }
      ],
      "name": "stagePrices",
      "outputs": [
        { "internalType": "uint256", "name": "", "type": "uint256" }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "totalMinted",
      "outputs": [
        { "internalType": "uint256", "name": "", "type": "uint256" }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "useFixedBNBPrice",
      "outputs": [
        { "internalType": "bool", "name": "", "type": "bool" }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "fixedBNBPrice",
      "outputs": [
        { "internalType": "uint256", "name": "", "type": "uint256" }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "token",
      "outputs": [
        { "internalType": "address", "name": "", "type": "address" }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "usdt",
      "outputs": [
        { "internalType": "address", "name": "", "type": "address" }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "usdc",
      "outputs": [
        { "internalType": "address", "name": "", "type": "address" }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "fundsWallet",
      "outputs": [
        { "internalType": "address", "name": "", "type": "address" }
      ],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "anonymous": false,
      "inputs": [
        { "indexed": true, "internalType": "address", "name": "buyer", "type": "address" },
        { "indexed": false, "internalType": "uint256", "name": "amount", "type": "uint256" },
        { "indexed": false, "internalType": "string", "name": "currency", "type": "string" }
      ],
      "name": "TokensPurchased",
      "type": "event"
    }
  ];

  var ERC20_ABI = [
    {
      "constant": true,
      "inputs": [],
      "name": "name",
      "outputs": [{ "name": "", "type": "string" }],
      "type": "function"
    },
    {
      "constant": true,
      "inputs": [],
      "name": "symbol",
      "outputs": [{ "name": "", "type": "string" }],
      "type": "function"
    },
    {
      "constant": true,
      "inputs": [],
      "name": "decimals",
      "outputs": [{ "name": "", "type": "uint8" }],
      "type": "function"
    },
    {
      "constant": true,
      "inputs": [
        { "name": "owner", "type": "address" }
      ],
      "name": "balanceOf",
      "outputs": [{ "name": "", "type": "uint256" }],
      "type": "function"
    },
    {
      "constant": true,
      "inputs": [
        { "name": "owner", "type": "address" },
        { "name": "spender", "type": "address" }
      ],
      "name": "allowance",
      "outputs": [{ "name": "", "type": "uint256" }],
      "type": "function"
    },
    {
      "constant": false,
      "inputs": [
        { "name": "spender", "type": "address" },
        { "name": "amount", "type": "uint256" }
      ],
      "name": "approve",
      "outputs": [{ "name": "", "type": "bool" }],
      "type": "function"
    }
  ];

  function getInjectedProvider() {
    if (window.ethereum) {
      return window.ethereum;
    }
    if (window.web3 && window.web3.currentProvider) {
      return window.web3.currentProvider;
    }
    return null;
  }

  function getWeb3() {
    var provider = getInjectedProvider();
    if (!provider) {
      throw new Error('No wallet provider found. Please install MetaMask or use a supported wallet.');
    }
    return new Web3(provider);
  }

  function getReadOnlyWeb3() {
    return new Web3(new Web3.providers.HttpProvider(CONFIG.rpcUrls[0]));
  }

  function getTokenSaleContract(web3Instance) {
    var web3 = web3Instance || getWeb3();
    return new web3.eth.Contract(TOKENSALE_ABI, CONFIG.tokenSaleAddress);
  }

  function getERC20Contract(tokenAddress, web3Instance) {
    var web3 = web3Instance || getWeb3();
    return new web3.eth.Contract(ERC20_ABI, tokenAddress);
  }

  function getUSDTContract(web3Instance) {
    return getERC20Contract(CONFIG.usdtAddress, web3Instance);
  }

  function getUSDCContract(web3Instance) {
    return getERC20Contract(CONFIG.usdcAddress, web3Instance);
  }

  function getEVPContract(web3Instance) {
    return getERC20Contract(CONFIG.tokenAddress, web3Instance);
  }

  window.CONTRACTS = {
    TOKENSALE_ABI: TOKENSALE_ABI,
    ERC20_ABI: ERC20_ABI,
    getInjectedProvider: getInjectedProvider,
    getWeb3: getWeb3,
    getReadOnlyWeb3: getReadOnlyWeb3,
    getTokenSaleContract: getTokenSaleContract,
    getERC20Contract: getERC20Contract,
    getUSDTContract: getUSDTContract,
    getUSDCContract: getUSDCContract,
    getEVPContract: getEVPContract
  };
})(window);