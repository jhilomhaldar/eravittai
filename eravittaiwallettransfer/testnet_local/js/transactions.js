let web3;
let account;

/* --- Helpers to send full receipt safely --- */

// Remove circular refs (just in case) so JSON.stringify won't fail
function decycle(value, seen = new WeakSet()) {
  if (value && typeof value === "object") {
    if (seen.has(value)) return undefined;
    seen.add(value);

    if (Array.isArray(value)) {
      return value.map(v => decycle(v, seen));
    }

    const out = {};
    for (const k of Object.keys(value)) {
      out[k] = decycle(value[k], seen);
    }
    return out;
  }
  return value;
}

// JSON.stringify that also converts BigInt/BigNumber-like values to strings
function jsonSafeStringify(value) {
  return JSON.stringify(
    decycle(value),
    (k, v) => {
      if (typeof v === "bigint") return v.toString();
      if (v && (v._isBigNumber || v.type === "BigNumber")) return v.toString();
      return v;
    }
  );
}

/* --- Your original logic --- */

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
  const amountInWei = web3.utils.toBN(amount * 10 ** decimals); // (kept your logic)

  token.methods.transfer(to, amountInWei).send({ from: account })
    .on("transactionHash", function(hash) {
      document.getElementById("status").innerText = "Transaction sent: " + hash;
    })
    .on("receipt", function(receipt) {
      console.log(receipt);
      document.getElementById("status").innerText += "\n✅ Transfer successful!";

      const payload = {
        from: account,
        to: to,
        amount: amount,
        blockHash: receipt.blockHash,
        blockNumber: receipt.blockNumber,
        txHash: receipt.transactionHash,
        gasUsed: receipt.gasUsed,
        token: tokenType,
        // send the entire receipt safely
        serverResponse: decycle(receipt)
      };

      fetch("http://localprojects.local/eravittaiwallettransfer/testnet_local/getresponse.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: jsonSafeStringify(payload)
      });
    })
    .on("error", function(error) {
      document.getElementById("status").innerText = "❌ Error: " + error.message;
    });
}