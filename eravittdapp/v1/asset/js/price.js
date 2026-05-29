document.addEventListener("DOMContentLoaded", async function () {
  const rateDisplay = document.getElementById("evpRate");
  const amountInput = document.getElementById("amount");
  const tokenAmountInput = document.getElementById("tokenAmount");
  const currencySelect = document.getElementById("currency");
  const amountLabel = document.getElementById("amountLabel");

  const tokenSaleAddress = "0xc41225D05577366B636FA045A2B0717Dd5DBeB4a";
  const tokenSaleABI = [
    {
      "inputs": [
        { "internalType": "uint256", "name": "amount", "type": "uint256" },
        { "internalType": "string", "name": "currency", "type": "string" }
      ],
      "name": "getUserTokenEstimate",
      "outputs": [{ "internalType": "uint256", "name": "", "type": "uint256" }],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [],
      "name": "getCurrentPrice",
      "outputs": [{ "internalType": "uint256", "name": "", "type": "uint256" }],
      "stateMutability": "view",
      "type": "function"
    }
  ];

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

    if (currency === "BNB" && amount < 0.001) {
      tokenAmountInput.value = "Too small";
      return;
    }

    let scaledAmount;
    if (currency === "BNB") {
      scaledAmount = web3.utils.toWei(amount.toString(), "ether");
    } else {
      scaledAmount = amount.toString();
    }

    console.log("Calling getUserTokenEstimate with:", scaledAmount, currency);

    try {
      const evp = await contract.methods.getUserTokenEstimate(scaledAmount, currency).call();
      tokenAmountInput.value = web3.utils.fromWei(evp.toString(), "ether");
    } catch (err) {
      console.error("Estimate failed", err);
      tokenAmountInput.value = "Unavailable";
    }
  }

  async function loadCurrentPrice() {
    try {
      const price = await contract.methods.getCurrentPrice().call();
      const formatted = (price / 10000).toFixed(4);
      rateDisplay.textContent = formatted;
    } catch (err) {
      console.error("Price fetch failed:", err);
      rateDisplay.textContent = "Error";
    }
  }

  updateLabel();
  loadCurrentPrice();
});
