document.addEventListener("DOMContentLoaded", async function () {
  const rateDisplay = document.getElementById("evpRate");
  const amountInput = document.getElementById("amount");
  const tokenAmountInput = document.getElementById("tokenAmount");
  const currencySelect = document.getElementById("currency");
  const amountLabel = document.getElementById("amountLabel");

  let contract;

  async function ensureContract(){
    const provider = await ERV_getProvider();
    contract = new ethers.Contract(CONFIG.addresses.tokenSale, CONFIG.abi.tokenSale, provider);
  }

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
    try{
      await ensureContract();
      const amount = parseFloat(amountInput.value);
      const currency = currencySelect.value;
      if (!amount || isNaN(amount)) { tokenAmountInput.value = ""; return; }

      let scaled;
      if (currency === "BNB") {
        scaled = ethers.parseEther(String(amount));
      } else {
        scaled = BigInt(round(amount * 1_000_000)); // assume 6 decimals for estimate
      }

      const evp = await contract.getUserTokenEstimate(scaled, currency);
      tokenAmountInput.value = ethers.formatUnits(evp, 18);
    }catch(e){
      tokenAmountInput.value = "Unavailable";
      console.debug("Estimate failed", e?.message || e);
    }
  }

  function round(x){ return Math.round(x); }

  async function loadCurrentPrice() {
    try {
      await ensureContract();
      const price = await contract.getCurrentPrice();
      const formatted = (Number(price) / 10000).toFixed(4);
      rateDisplay.textContent = formatted;
    } catch (err) {
      console.error("Price fetch failed:", err);
      rateDisplay.textContent = "Error";
    }
  }

  updateLabel();
  loadCurrentPrice();
  calculateEVP();
});
