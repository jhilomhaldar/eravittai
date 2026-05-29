(function (window, document) {

  async function initPriceModule() {

    const rateDisplay = document.getElementById("evpRate");
    const amountInput = document.getElementById("amount");
    const tokenAmountInput = document.getElementById("tokenAmount");
    const currencySelect = document.getElementById("currency");
    const amountLabel = document.getElementById("amountLabel");

    if (!amountInput || !tokenAmountInput || !currencySelect) return;

    let web3 = CONTRACTS.getReadOnlyWeb3();
    let contract = CONTRACTS.getTokenSaleContract(web3);

    async function loadCurrentPrice() {
      try {
        const price = await contract.methods.getCurrentPrice().call();

        if (rateDisplay) {
          rateDisplay.textContent = web3.utils.fromWei(price, "ether");
        }

      } catch (err) {
        console.error("Price load failed", err);
      }
    }

    function updateLabel() {
      const currency = currencySelect.value;
      amountLabel.textContent = `Enter Amount (${currency})`;
    }

    async function calculateEVP() {

      const amount = parseFloat(amountInput.value);
      const currency = currencySelect.value;

      if (!amount || isNaN(amount)) {
        tokenAmountInput.value = "";
        return;
      }

      try {

        let scaledAmount;

        if (currency === "BNB") {

          scaledAmount = web3.utils.toWei(amount.toString(), "ether");

        } else {

          const tokenAddr = currency === "USDT"
            ? CONFIG.usdtAddress
            : CONFIG.usdcAddress;

          const token = CONTRACTS.getERC20Contract(tokenAddr, web3);

          const decimals = await token.methods.decimals().call();

          const base = web3.utils.toBN(10).pow(web3.utils.toBN(decimals));

          scaledAmount = web3.utils.toBN(amount * 1000000)
            .mul(base)
            .div(web3.utils.toBN(1000000));

          scaledAmount = scaledAmount.toString();
        }

        const evp = await contract.methods
          .getUserTokenEstimate(scaledAmount, currency)
          .call();

        tokenAmountInput.value = web3.utils.fromWei(evp, "ether");

      } catch (err) {

        console.error("Estimate failed", err);
        tokenAmountInput.value = "Error";

      }
    }

    amountInput.addEventListener("input", calculateEVP);

    currencySelect.addEventListener("change", function () {
      updateLabel();
      calculateEVP();
    });

    updateLabel();
    loadCurrentPrice();

  }

  document.addEventListener("DOMContentLoaded", initPriceModule);

})(window, document);