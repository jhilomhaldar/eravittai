(function (window, document) {
  'use strict';

  function $(id) {
    return document.getElementById(id);
  }

  function setStatus(message, type, txHash) {
    var statusBox = $('txStatus');
    if (!statusBox) {
      if (message) {
        console.log('[TX STATUS][' + (type || 'info') + ']', message, txHash || '');
      }
      return;
    }

    statusBox.className = 'tx-status ' + (type || 'info');
    statusBox.innerHTML = '';

    var msg = document.createElement('div');
    msg.textContent = message || '';
    statusBox.appendChild(msg);

    if (txHash) {
      var link = document.createElement('a');
      link.href = CONFIG.explorerTxBase + txHash;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.textContent = 'View on BscScan';
      link.style.display = 'inline-block';
      link.style.marginTop = '8px';
      statusBox.appendChild(link);
    }
  }

  function setButtonState(isBusy) {
    var buyBtn = $('buyBtn');
    if (!buyBtn) return;

    if (isBusy) {
      buyBtn.disabled = true;
      buyBtn.setAttribute('data-original-text', buyBtn.textContent);
      buyBtn.textContent = 'Processing...';
    } else {
      buyBtn.disabled = false;
      buyBtn.textContent = buyBtn.getAttribute('data-original-text') || 'Buy Tokens';
    }
  }

  function sanitizeAmountString(value) {
    if (value === null || typeof value === 'undefined') {
      return '';
    }

    value = String(value).trim();

    if (!value) return '';
    if (!/^\d*\.?\d+$/.test(value)) return '';

    return value;
  }

  function toBaseUnitString(amountStr, decimals) {
    amountStr = sanitizeAmountString(amountStr);
    if (!amountStr) {
      throw new Error('Enter a valid amount.');
    }

    var parts = amountStr.split('.');
    var whole = parts[0] || '0';
    var fraction = parts[1] || '';

    if (fraction.length > decimals) {
      fraction = fraction.substring(0, decimals);
    }

    while (fraction.length < decimals) {
      fraction += '0';
    }

    var normalized = whole + fraction;
    normalized = normalized.replace(/^0+/, '');

    return normalized || '0';
  }

  async function ensureWalletAndNetwork() {
    if (!window.DAPP || !DAPP.wallet) {
      throw new Error('Wallet module not loaded.');
    }

    var account = await DAPP.wallet.getConnectedAccount();

    if (!account) {
      throw new Error('Please connect your wallet first.');
    }

    if (window.ethereum) {
      await DAPP.wallet.ensureBSCNetwork(window.ethereum);
    }

    var web3 = await DAPP.wallet.getActiveWeb3();
    var chainId = await web3.eth.getChainId();

    if (parseInt(chainId, 10) !== CONFIG.chainId) {
      throw new Error('Please switch to ' + CONFIG.chainName + '.');
    }

    return {
      account: account,
      web3: web3
    };
  }

  async function ensureSaleActive(contract) {
    var paused = false;

    try {
      paused = await contract.methods.isSalePaused().call();
    } catch (err) {
      console.warn('Could not verify sale pause state.', err);
    }

    if (paused) {
      throw new Error('Token sale is currently paused.');
    }
  }

  async function ensureNativeBalance(web3, account, weiAmount) {
    var balance = await web3.eth.getBalance(account);

    if (web3.utils.toBN(balance).lt(web3.utils.toBN(weiAmount))) {
      throw new Error('Insufficient BNB balance.');
    }
  }

  async function ensureTokenBalance(tokenContract, account, requiredAmountBase, symbol) {
    if (!tokenContract.methods.balanceOf) {
      return;
    }

    var balance = await tokenContract.methods.balanceOf(account).call();

    if (window.Web3.utils.toBN(balance).lt(window.Web3.utils.toBN(requiredAmountBase))) {
      throw new Error('Insufficient ' + symbol + ' balance.');
    }
  }

  async function ensureAllowance(tokenContract, owner, spender, requiredAmountBase, symbol) {
    var allowance = await tokenContract.methods.allowance(owner, spender).call();

    if (window.Web3.utils.toBN(allowance).gte(window.Web3.utils.toBN(requiredAmountBase))) {
      return;
    }

    setStatus('Approval required for ' + symbol + '. Please confirm the approval transaction in your wallet.', 'info');

    var approvalTx = await tokenContract.methods
      .approve(spender, requiredAmountBase)
      .send({ from: owner });

    setStatus(symbol + ' approved successfully.', 'success', approvalTx.transactionHash || '');
  }

  async function handleBNBBuy(contract, web3, account, amountStr) {
    var weiAmount = web3.utils.toWei(amountStr, 'ether');

    await ensureNativeBalance(web3, account, weiAmount);

    setStatus('Please confirm the BNB purchase in your wallet.', 'info');

    var tx = await contract.methods.buyWithBNB().send({
      from: account,
      value: weiAmount
    });

    setStatus('BNB purchase successful.', 'success', tx.transactionHash || '');

    return tx;
  }

  async function handleStablecoinBuy(contract, web3, account, currency, amountStr) {
    var tokenAddress = currency === 'USDT' ? CONFIG.usdtAddress : CONFIG.usdcAddress;
    var tokenContract = CONTRACTS.getERC20Contract(tokenAddress, web3);
    var decimals = await tokenContract.methods.decimals().call();
    var scaledAmount = toBaseUnitString(amountStr, parseInt(decimals, 10));

    await ensureTokenBalance(tokenContract, account, scaledAmount, currency);
    await ensureAllowance(tokenContract, account, CONFIG.tokenSaleAddress, scaledAmount, currency);

    setStatus('Please confirm the ' + currency + ' purchase in your wallet.', 'info');

    var tx;
    if (currency === 'USDT') {
      tx = await contract.methods.buyWithUSDT(scaledAmount).send({ from: account });
    } else {
      tx = await contract.methods.buyWithUSDC(scaledAmount).send({ from: account });
    }

    setStatus(currency + ' purchase successful.', 'success', tx.transactionHash || '');

    return tx;
  }

  function clearAmountFields() {
    var amountInput = $('amount');
    var tokenAmountInput = $('tokenAmount');

    if (amountInput) amountInput.value = '';
    if (tokenAmountInput) tokenAmountInput.value = '';
  }

  async function buyTokens() {
    var amountInput = $('amount');
    var currencySelect = $('currency');

    if (!amountInput || !currencySelect) {
      return;
    }

    var amountStr = sanitizeAmountString(amountInput.value);
    var currency = currencySelect.value;

    if (!amountStr) {
      setStatus('Enter a valid amount.', 'error');
      return;
    }

    if (CONFIG.supportedCurrencies.indexOf(currency) === -1) {
      setStatus('Unsupported currency selected.', 'error');
      return;
    }

    setButtonState(true);

    try {
      var ctx = await ensureWalletAndNetwork();
      var contract = CONTRACTS.getTokenSaleContract(ctx.web3);

      await ensureSaleActive(contract);

      if (currency === 'BNB') {
        await handleBNBBuy(contract, ctx.web3, ctx.account, amountStr);
      } else {
        await handleStablecoinBuy(contract, ctx.web3, ctx.account, currency, amountStr);
      }

      clearAmountFields();

      if (typeof window.refreshPriceEstimate === 'function') {
        window.refreshPriceEstimate();
      }

      if (typeof window.refreshAnalytics === 'function') {
        window.refreshAnalytics();
      }
    } catch (error) {
      console.error('Purchase failed:', error);

      var message = (error && error.message) ? error.message : 'Purchase failed.';
      if (/user denied|user rejected|denied transaction signature/i.test(message)) {
        message = 'Transaction was rejected in wallet.';
      }

      setStatus(message, 'error');
    } finally {
      setButtonState(false);
    }
  }

  function initBuyTokenModule() {
    var buyBtn = $('buyBtn');
    if (!buyBtn) return;

    buyBtn.addEventListener('click', function () {
      buyTokens();
    });
  }

  document.addEventListener('DOMContentLoaded', initBuyTokenModule);
})(window, document);