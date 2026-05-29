document.addEventListener("DOMContentLoaded", async function () {
  const rateDisplay = document.getElementById("evpRate");
  const amountInput = document.getElementById("amount");
  const tokenAmountInput = document.getElementById("tokenAmount");
  const currencySelect = document.getElementById("currency");
  const amountLabel = document.getElementById("amountLabel");

  const tokenSaleAddress = "0xF232dBaD524FEc115427C50695D98e68CC69a9b7";
  const tokenSaleABI = [{
    "inputs": [
      { "internalType": "uint256", "name": "amount", "type": "uint256" },
      { "internalType": "string", "name": "currency", "type": "string" }
    ],
    "name": "getUserTokenEstimate",
    "outputs": [{ "internalType": "uint256", "name": "", "type": "uint256" }],
    "stateMutability": "view",
    "type": "function"
  }];

  const web3 = new Web3(window.ethereum || window.web3.currentProvider);
  const contract = new web3.eth.Contract(tokenSaleABI, tokenSaleAddress);

  amountInput.addEventListener("input", calculateEVP);
  currencySelect.addEventListener("change", () => {
    updateLabel();
    calculateEVP();
  });

  function updateLabel() {
    const selected = currencySelect.value;
    amountLabel.textContent = `Enter Amount (${selected}):`;
  }

  async function calculateEVP() {
    const amount = parseFloat(amountInput.value);
    const currency = currencySelect.value;
    if (isNaN(amount)) {
      tokenAmountInput.value = "";
      return;
    }

    let scaledAmount;
    if (currency === "BNB") {
      scaledAmount = web3.utils.toWei(amount.toString(), "ether");
    } else {
      scaledAmount = amount.toString();
    }

    try {
      const evp = await contract.methods.getUserTokenEstimate(scaledAmount, currency).call();
      tokenAmountInput.value = web3.utils.fromWei(evp.toString(), "ether");
    } catch (err) {
      console.error("Estimate failed", err);
      tokenAmountInput.value = "Error";
    }
  }

  updateLabel();
});