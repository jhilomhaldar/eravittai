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
        await connectWithMetaMask();
      } else if (wallet === 'trust') {
        alert('Trust Wallet is handled via WalletConnect QR. Please scan QR to connect.');
      } else if (wallet === 'walletconnect') {
        await connectWithWalletConnect();
      }
    });
  });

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