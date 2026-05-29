document.addEventListener('DOMContentLoaded', async () => {
  const buyBtn = document.getElementById('buyBtn');
  const amountInput = document.getElementById('amount');
  const currencySelect = document.getElementById('currency');

  const tokenSaleAddress = "0xF232dBaD524FEc115427C50695D98e68CC69a9b7";
  const usdtAddress = "0x84F0CBa97a3444eB53E74d91218EAEB20C9eab8a";
  const usdcAddress = "0xF23cFCbf03C80b880Dd34B404A73197695Ad6783";

  const tokenSaleABI = [
    { "inputs": [], "name": "buyWithBNB", "outputs": [], "stateMutability": "payable", "type": "function" },
    { "inputs": [{ "internalType": "uint256", "name": "amount", "type": "uint256" }], "name": "buyWithUSDT", "outputs": [], "stateMutability": "nonpayable", "type": "function" },
    { "inputs": [{ "internalType": "uint256", "name": "amount", "type": "uint256" }], "name": "buyWithUSDC", "outputs": [], "stateMutability": "nonpayable", "type": "function" },
    {
      "anonymous": false,
      "inputs": [
        { "indexed": true, "internalType": "address", "name": "buyer", "type": "address" },
        { "indexed": false, "internalType": "uint256", "name": "amount", "type": "uint256" },
        { "indexed": false, "internalType": "string", "name": "currency", "type": "string" }
      ],
      "name": "TokensPurchased",
      "type": "event"
    }
  ];

  const erc20ABI = [
    { "constant": true, "inputs": [], "name": "decimals", "outputs": [{ "name": "", "type": "uint8" }], "type": "function" },
    { "constant": true, "inputs": [{ "name": "owner", "type": "address" }, { "name": "spender", "type": "address" }], "name": "allowance", "outputs": [{ "name": "", "type": "uint256" }], "type": "function" },
    { "constant": false, "inputs": [{ "name": "spender", "type": "address" }, { "name": "amount", "type": "uint256" }], "name": "approve", "outputs": [{ "name": "", "type": "bool" }], "type": "function" }
  ];

  buyBtn.addEventListener('click', async () => {
    const amount = parseFloat(amountInput.value);
    const currency = currencySelect.value;

    if (!amount || isNaN(amount)) {
      alert('Enter a valid amount.');
      return;
    }

    const web3 = new Web3(window.ethereum || window.web3.currentProvider);
    const accounts = await web3.eth.getAccounts();
    const user = accounts[0];

    const contract = new web3.eth.Contract(tokenSaleABI, tokenSaleAddress);

    try {
      if (currency === 'BNB') {
        const weiAmount = web3.utils.toWei(amount.toString(), 'ether');
        const tx = await contract.methods.buyWithBNB().send({
          from: user,
          value: weiAmount
        });

        console.log("✅ Transaction Hash:", tx.transactionHash);
        console.log("⏱️ Block Number:", tx.blockNumber);
        console.log("💸 Gas Used:", tx.gasUsed);
        console.log("📥 Buyer Address:", user);

        if (tx.events && tx.events.TokensPurchased) {
          const event = tx.events.TokensPurchased.returnValues;
          console.log("🧾 TokensPurchased Event:");
          console.log("🪙 Amount of EVP Minted:", event.amount);
          console.log("💰 Currency Used:", event.currency);
        } else {
          console.log("⚠️ No TokensPurchased event found.");
        }

        alert("✅ Purchase successful with BNB!");
      } else {
        const tokenAddr = currency === 'USDT' ? usdtAddress : usdcAddress;
        const token = new web3.eth.Contract(erc20ABI, tokenAddr);
        const decimals = await token.methods.decimals().call();
        const scaledAmount = web3.utils.toBN(amount * (10 ** decimals));

        const allowance = await token.methods.allowance(user, tokenSaleAddress).call();
        if (web3.utils.toBN(allowance).lt(scaledAmount)) {
          await token.methods.approve(tokenSaleAddress, scaledAmount).send({ from: user });
        }

        let tx;
        if (currency === 'USDT') {
          tx = await contract.methods.buyWithUSDT(scaledAmount).send({ from: user });
        } else {
          tx = await contract.methods.buyWithUSDC(scaledAmount).send({ from: user });
        }

        console.log("✅ Transaction Hash:", tx.transactionHash);
        console.log("⏱️ Block Number:", tx.blockNumber);
        console.log("💸 Gas Used:", tx.gasUsed);
        console.log("📥 Buyer Address:", user);

        if (tx.events && tx.events.TokensPurchased) {
          const event = tx.events.TokensPurchased.returnValues;
          console.log("🧾 TokensPurchased Event:");
          console.log("🪙 Amount of EVP Minted:", event.amount);
          console.log("💰 Currency Used:", event.currency);
        } else {
          console.log("⚠️ No TokensPurchased event found.");
        }

        alert(`✅ Purchase successful with ${currency}!`);
      }
    } catch (err) {
      console.error(err);
      alert(`❌ ${currency} purchase failed.`);
    }
  });
});
