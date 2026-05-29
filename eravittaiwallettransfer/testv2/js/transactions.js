
let web3;
let account;

async function connectWallet() {
  if (window.ethereum) {
    web3 = new Web3(window.ethereum);
    await window.ethereum.enable();
    const accounts = await web3.eth.getAccounts();
    account = accounts[0];
    document.getElementById("account").innerText = account;
  } else {
    alert("Please install MetaMask!");
  }
}

async function sendToken() {
  const to = document.getElementById("recipient").value;
  const amount = document.getElementById("amount").value;
  const tokenType = document.getElementById("tokenSelect").value;

  if (!web3 || !account || !to || !amount) {
    alert("Please fill in all fields and connect your wallet.");
    return;
  }

  let abi, tokenAddress;
  if (tokenType === "evp") {
    abi = EVP_ABI;
    tokenAddress = EVP_TOKEN_ADDRESS;
  } else if (tokenType === "usdt") {
    abi = USDT_ABI;
    tokenAddress = USDT_TOKEN_ADDRESS;
  } else if (tokenType === "usdc") {
    abi = USDC_ABI;
    tokenAddress = USDC_TOKEN_ADDRESS;
  }

  const token = new web3.eth.Contract(abi, tokenAddress);
  const decimals = await token.methods.decimals().call();
  const amountInWei = web3.utils.toBN(amount * 10 ** decimals);

  token.methods.transfer(to, amountInWei).send({ from: account })
    .on("transactionHash", function(hash) {
      document.getElementById("status").innerText = "Transaction sent: " + hash;
    })
    .on("receipt", function(receipt) {
      document.getElementById("status").innerText += "\n✅ Transfer successful!";

      fetch("http://localprojects.local/eravittaiwallettransfer/getresponse.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          from: account,
          to: to,
          amount: amount,
          txHash: receipt.transactionHash,
          blockNumber: receipt.blockNumber,
          gasUsed: receipt.gasUsed,
          token: tokenType
        })
      });
    })
    .on("error", function(error) {
      document.getElementById("status").innerText = "❌ Error: " + error.message;
    });
}
