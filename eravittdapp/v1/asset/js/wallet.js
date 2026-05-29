
let connectedAccount = null;

window.addEventListener('DOMContentLoaded', () => {
  const connectButton = document.getElementById('connectWalletBtn');
  const modal = document.getElementById('walletModal');
  const closeModal = document.querySelector('.close');
  const walletOptions = document.querySelectorAll('.wallet-option');
  const walletAddressDisplay = document.getElementById('walletAddress');

  connectButton.onclick = () => {
    modal.style.display = 'block';
  };

  closeModal.onclick = () => {
    modal.style.display = 'none';
  };

  window.onclick = function (event) {
    if (event.target === modal) {
      modal.style.display = 'none';
    }
  };

  walletOptions.forEach(option => {
    option.addEventListener('click', async function () {
      const wallet = this.getAttribute('data-wallet');

      if (wallet === 'metamask') {
        await switchToBSCStableRPC(); // force switch before connecting
        await connectWithMetaMask();
      } else if (wallet === 'trust') {
        alert('Trust Wallet is handled via WalletConnect QR. Please scan QR to connect.');
      } else if (wallet === 'walletconnect') {
        await connectWithWalletConnect();
      }
    });
  });

  async function switchToBSCStableRPC() {
    if (!window.ethereum) return;

    try {
      await window.ethereum.request({
        method: 'wallet_addEthereumChain',
        params: [{
          chainId: '0x61',
          chainName: 'BSC Testnet (Stable)',
          nativeCurrency: {
            name: 'tBNB',
            symbol: 'tBNB',
            decimals: 18
          },
          rpcUrls: ['https://bsc-testnet.publicnode.com'],
          blockExplorerUrls: ['https://testnet.bscscan.com']
        }]
      });
    } catch (addErr) {
      console.error("Error adding BSC Testnet (Stable)", addErr);
    }
  }

  async function connectWithMetaMask() {
    if (typeof window.ethereum !== 'undefined') {
      try {
        const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
        connectedAccount = accounts[0];
        displayWalletAddress(connectedAccount);
        modal.style.display = 'none';
      } catch (err) {
        console.error('MetaMask connection failed', err);
      }
    } else {
      alert('MetaMask not found. Use WalletConnect instead.');
    }
  }

  async function connectWithWalletConnect() {
    try {
      const provider = new WalletConnectProvider.default({
        rpc: {
          97: 'https://bsc-testnet.publicnode.com',  // fallback 1
          1: 'https://rpc.ankr.com/bsc_testnet_chapel',  // fallback 2
          2: 'https://endpoints.omniatech.io/v1/bsc/testnet/public'  // fallback 3
        },
        chainId: 97
      });

      await provider.enable();
      connectedAccount = provider.accounts[0];
      displayWalletAddress(connectedAccount);
      modal.style.display = 'none';
    } catch (err) {
      console.error('WalletConnect failed', err);
    }
  }

  function displayWalletAddress(address) {
    walletAddressDisplay.textContent = 'Connected: ' + address;
  }
});
