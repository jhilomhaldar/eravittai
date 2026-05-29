var DAPP = window.DAPP || {};

(function (window, document) {
  'use strict';

  var connectedAccount = null;
  var connectedProviderType = null;
  var walletConnectProvider = null;
  var walletModal = null;
  var walletAddressDisplay = null;
  var connectButton = null;
  var closeModalButton = null;
  var walletOptions = [];

  function initWalletUI() {
    connectButton = document.getElementById('connectWalletBtn');
    walletModal = document.getElementById('walletModal');
    walletAddressDisplay = document.getElementById('walletAddress');
    closeModalButton = document.querySelector('.close');
    walletOptions = document.querySelectorAll('.wallet-option');

    if (connectButton) {
      connectButton.onclick = function () {
        if (walletModal) {
          walletModal.style.display = 'block';
        }
      };
    }

    if (closeModalButton) {
      closeModalButton.onclick = function () {
        if (walletModal) {
          walletModal.style.display = 'none';
        }
      };
    }

    window.onclick = function (event) {
      if (event.target === walletModal) {
        walletModal.style.display = 'none';
      }
    };

    if (walletOptions && walletOptions.length > 0) {
      for (var i = 0; i < walletOptions.length; i++) {
        walletOptions[i].addEventListener('click', handleWalletOptionClick);
      }
    }

    refreshWalletUI();
  }

  function handleWalletOptionClick() {
    var walletType = this.getAttribute('data-wallet');

    if (walletType === 'metamask') {
      connectWithMetaMask();
    } else if (walletType === 'trust') {
      connectWithTrustWallet();
    } else if (walletType === 'walletconnect') {
      connectWithWalletConnect();
    }
  }

  async function connectWithMetaMask() {
    if (typeof window.ethereum === 'undefined') {
      alert('No injected wallet found. Please install MetaMask or use a supported wallet.');
      return;
    }

    try {
      await ensureBSCNetwork(window.ethereum);

      var accounts = await window.ethereum.request({
        method: 'eth_requestAccounts'
      });

      if (!accounts || !accounts.length) {
        alert('No wallet account found.');
        return;
      }

      connectedAccount = accounts[0];
      connectedProviderType = 'metamask';

      bindInjectedWalletEvents(window.ethereum);
      refreshWalletUI();
      closeWalletModal();
      notifyWalletChanged();
    } catch (error) {
      console.error('MetaMask connection failed:', error);
      alert(getReadableWalletError(error, 'MetaMask connection failed.'));
    }
  }

  async function connectWithTrustWallet() {
    if (typeof window.ethereum !== 'undefined') {
      try {
        await ensureBSCNetwork(window.ethereum);

        var accounts = await window.ethereum.request({
          method: 'eth_requestAccounts'
        });

        if (!accounts || !accounts.length) {
          alert('No wallet account found.');
          return;
        }

        connectedAccount = accounts[0];
        connectedProviderType = 'trust';

        bindInjectedWalletEvents(window.ethereum);
        refreshWalletUI();
        closeWalletModal();
        notifyWalletChanged();
        return;
      } catch (error) {
        console.error('Trust Wallet injected connection failed:', error);
      }
    }

    alert('Trust Wallet direct browser connection is not available here. Please open the dApp inside Trust Wallet browser or use WalletConnect.');
  }

  async function connectWithWalletConnect() {
    if (typeof WalletConnectProvider === 'undefined' || !WalletConnectProvider.default) {
      alert('WalletConnect library is not loaded.');
      return;
    }

    try {
      walletConnectProvider = new WalletConnectProvider.default({
        rpc: {
          56: CONFIG.rpcUrls[0]
        },
        chainId: CONFIG.chainId
      });

      await walletConnectProvider.enable();

      if (!walletConnectProvider.accounts || !walletConnectProvider.accounts.length) {
        alert('No wallet account found.');
        return;
      }

      connectedAccount = walletConnectProvider.accounts[0];
      connectedProviderType = 'walletconnect';

      bindWalletConnectEvents(walletConnectProvider);
      refreshWalletUI();
      closeWalletModal();
      notifyWalletChanged();
    } catch (error) {
      console.error('WalletConnect failed:', error);
      alert(getReadableWalletError(error, 'WalletConnect connection failed.'));
    }
  }

  async function ensureBSCNetwork(provider) {
    if (!provider || !provider.request) {
      throw new Error('Wallet provider is unavailable.');
    }

    var currentChainId = await provider.request({ method: 'eth_chainId' });

    if (currentChainId && currentChainId.toLowerCase() === CONFIG.chainHex.toLowerCase()) {
      return true;
    }

    try {
      await provider.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: CONFIG.chainHex }]
      });
      return true;
    } catch (switchError) {
      if (switchError.code === 4902) {
        await provider.request({
          method: 'wallet_addEthereumChain',
          params: [{
            chainId: CONFIG.chainHex,
            chainName: CONFIG.chainName,
            nativeCurrency: CONFIG.nativeCurrency,
            rpcUrls: CONFIG.rpcUrls,
            blockExplorerUrls: CONFIG.blockExplorerUrls
          }]
        });
        return true;
      }

      throw switchError;
    }
  }

  function bindInjectedWalletEvents(provider) {
    if (!provider || provider.__eravittWalletEventsBound) {
      return;
    }

    provider.on('accountsChanged', function (accounts) {
      if (accounts && accounts.length) {
        connectedAccount = accounts[0];
      } else {
        connectedAccount = null;
      }

      refreshWalletUI();
      notifyWalletChanged();
    });

    provider.on('chainChanged', function () {
      setTimeout(function () {
        window.location.reload();
      }, 200);
    });

    provider.on('disconnect', function () {
      connectedAccount = null;
      connectedProviderType = null;
      refreshWalletUI();
      notifyWalletChanged();
    });

    provider.__eravittWalletEventsBound = true;
  }

  function bindWalletConnectEvents(provider) {
    if (!provider || provider.__eravittWalletEventsBound) {
      return;
    }

    provider.on('accountsChanged', function (accounts) {
      if (accounts && accounts.length) {
        connectedAccount = accounts[0];
      } else {
        connectedAccount = null;
      }

      refreshWalletUI();
      notifyWalletChanged();
    });

    provider.on('chainChanged', function () {
      setTimeout(function () {
        window.location.reload();
      }, 200);
    });

    provider.on('disconnect', function () {
      connectedAccount = null;
      connectedProviderType = null;
      walletConnectProvider = null;
      refreshWalletUI();
      notifyWalletChanged();
    });

    provider.__eravittWalletEventsBound = true;
  }

  function refreshWalletUI() {
    if (!walletAddressDisplay) {
      return;
    }

    if (connectedAccount) {
      walletAddressDisplay.textContent = 'Connected: ' + shortenAddress(connectedAccount);

      if (connectButton) {
        connectButton.textContent = 'Wallet Connected';
      }
    } else {
      walletAddressDisplay.textContent = 'Not Connected';

      if (connectButton) {
        connectButton.textContent = 'Connect Wallet';
      }
    }
  }

  function closeWalletModal() {
    if (walletModal) {
      walletModal.style.display = 'none';
    }
  }

  function shortenAddress(address) {
    if (!address || address.length < 10) {
      return address || '';
    }

    return address.slice(0, 6) + '...' + address.slice(-4);
  }

  function getReadableWalletError(error, fallbackMessage) {
    if (!error) {
      return fallbackMessage;
    }

    if (error.message) {
      return error.message;
    }

    return fallbackMessage;
  }

  function notifyWalletChanged() {
    if (typeof window.onWalletStateChanged === 'function') {
      window.onWalletStateChanged({
        account: connectedAccount,
        providerType: connectedProviderType
      });
    }
  }

  async function autoReconnectInjectedWallet() {
    if (typeof window.ethereum === 'undefined' || !window.ethereum.request) {
      return;
    }

    try {
      var accounts = await window.ethereum.request({
        method: 'eth_accounts'
      });

      if (accounts && accounts.length) {
        connectedAccount = accounts[0];
        connectedProviderType = 'injected';
        bindInjectedWalletEvents(window.ethereum);
        refreshWalletUI();
        notifyWalletChanged();
      }
    } catch (error) {
      console.error('Auto reconnect failed:', error);
    }
  }

  async function getConnectedAccount() {
    return connectedAccount;
  }

  function getProviderType() {
    return connectedProviderType;
  }

  function isWalletConnected() {
    return !!connectedAccount;
  }

  async function getActiveWeb3() {
    if (connectedProviderType === 'walletconnect' && walletConnectProvider) {
      return new Web3(walletConnectProvider);
    }

    if (window.ethereum) {
      return new Web3(window.ethereum);
    }

    throw new Error('No active wallet provider found.');
  }

  async function disconnectWallet() {
    try {
      if (connectedProviderType === 'walletconnect' && walletConnectProvider) {
        await walletConnectProvider.disconnect();
      }
    } catch (error) {
      console.error('Wallet disconnect error:', error);
    }

    connectedAccount = null;
    connectedProviderType = null;
    walletConnectProvider = null;
    refreshWalletUI();
    notifyWalletChanged();
  }

  DAPP.wallet = {
    initWalletUI: initWalletUI,
    connectWithMetaMask: connectWithMetaMask,
    connectWithTrustWallet: connectWithTrustWallet,
    connectWithWalletConnect: connectWithWalletConnect,
    ensureBSCNetwork: ensureBSCNetwork,
    getConnectedAccount: getConnectedAccount,
    getProviderType: getProviderType,
    isWalletConnected: isWalletConnected,
    getActiveWeb3: getActiveWeb3,
    disconnectWallet: disconnectWallet,
    shortenAddress: shortenAddress
  };

  window.DAPP = DAPP;

  document.addEventListener('DOMContentLoaded', function () {
    initWalletUI();
    autoReconnectInjectedWallet();
  });
})(window, document);