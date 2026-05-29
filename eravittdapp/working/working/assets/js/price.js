document.addEventListener("DOMContentLoaded", function () {
  const rateDisplay = document.getElementById("evpRate");
  const amountInput = document.getElementById("amount");
  const tokenAmountInput = document.getElementById("tokenAmount");

  async function fetchBNBPrice() {
    try {
      const response = await fetch("https://api.binance.com/api/v3/ticker/price?symbol=BNBUSDT");
      const data = await response.json();
      const bnbPrice = parseFloat(data.price);
      
      // Assume 1 EVP = 1 USDT worth of BNB
      rateDisplay.textContent = bnbPrice.toFixed(3);

      amountInput.addEventListener("input", () => {
        const bnb = parseFloat(amountInput.value);
        if (!isNaN(bnb)) {
          const evpTokens = bnb * bnbPrice;
          tokenAmountInput.value = evpTokens.toFixed(2);
        } else {
          tokenAmountInput.value = "";
        }
      });
    } catch (error) {
      console.error("Error fetching BNB price:", error);
      rateDisplay.textContent = "Error";
    }
  }

  fetchBNBPrice();
});
