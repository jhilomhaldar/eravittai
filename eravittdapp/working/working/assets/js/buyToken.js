// assets/js/buytoken.js

document.addEventListener('DOMContentLoaded', () => {
  const buyBtn = document.getElementById('buyBtn');
  const amountInput = document.getElementById('amount');

  if (!buyBtn || !amountInput) return;

  buyBtn.addEventListener('click', async () => {
    const amountInBNB = amountInput.value;

    if (!window.ethereum || !window.web3) {
      alert('Wallet not found. Please connect first.');
      return;
    }

    if (!amountInBNB || isNaN(amountInBNB) || parseFloat(amountInBNB) <= 0) {
      alert('Enter a valid BNB amount');
      return;
    }

    try {
      const web3 = new Web3(window.ethereum);
      const accounts = await web3.eth.getAccounts();
      const userAddress = accounts[0];

      const contractAddress = "0x76D05b091404C7B323A4eA72119e648aC33d5921";

      const contractABI = [
        {
          "inputs": [],
          "name": "buyTokens",
          "outputs": [],
          "stateMutability": "payable",
          "type": "function"
        }
      ];

      const tokenSaleContract = new web3.eth.Contract(contractABI, contractAddress);

      const valueInWei = web3.utils.toWei(amountInBNB, 'ether');

      await tokenSaleContract.methods.buyTokens().send({
        from: userAddress,
        value: valueInWei
      });

      alert('✅ Token purchase successful!');
    } catch (err) {
      console.error('Token purchase failed:', err);
      alert('❌ Token purchase failed. Check console for details.');
    }
  });
});
