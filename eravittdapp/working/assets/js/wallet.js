let connectedAccount = null;

// Wait for the DOM to fully load
window.addEventListener('DOMContentLoaded', () => {
  const connectButton = document.getElementById('connectWalletBtn');
  const modal = document.getElementById('walletModal');
  const closeModal = document.querySelector('.close');
  const walletOptions = document.querySelectorAll('.wallet-option');
  const walletAddressDisplay = document.getElementById('walletAddress');

  // Open modal
  connectButton.onclick = () => {
    modal.style.display = 'block';
  };

  // Close modal
  closeModal.onclick = () => {
    modal.style.display = 'none';
  };

  // Close modal when clicking outside
  window.onclick = function (event) {
    if (event.target === modal) {
      modal.style.display = 'none';
    }
  };

  // Handle wallet option click
  walletOptions.forEach(option => {
    option.addEventListener('click', async function () {
      const wallet = this.getAttribute('data-wallet');

      if (wallet === 'metamask') {
        await connectWithMetaMask();
      } else if (wallet === 'trust') {
        await connectWithTrustWallet();
      } else if (wallet === 'walletconnect') {
        await connectWithWalletConnect();
      }
    });
  });

  // MetaMask connection
  async function connectWithMetaMask() {
    if (typeof window.ethereum !== 'undefined' && window.ethereum.isMetaMask) {
      try {
        const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
        connectedAccount = accounts[0];
        displayWalletAddress(connectedAccount);
        modal.style.display = 'none';
      } catch (err) {
        console.error('MetaMask connection failed', err);
      }
    } else {
      alert('MetaMask not found. Please install it or use WalletConnect.');
    }
  }

  // Trust Wallet connection (fallbacks to WalletConnect)
  async function connectWithTrustWallet() {
    alert('Trust Wallet is always connected via WalletConnect QR. Coming soon.');
    // Future: Show WalletConnect QR and detect Trust Wallet
  }

  // WalletConnect logic
  async function connectWithWalletConnect() {
    try {
      const provider = new WalletConnectProvider.default({
        rpc: {
          97: 'https://data-seed-prebsc-1-s1.binance.org:8545'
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
