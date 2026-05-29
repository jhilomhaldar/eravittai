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


// Force BSC mainnet (56)
async function ensureBscMainnet() {
  const BSC = {
    chainId: "0x38", // 56
    chainName: "BNB Smart Chain",
    nativeCurrency: { name: "BNB", symbol: "BNB", decimals: 18 },
    rpcUrls: ["https://bsc-dataseed.binance.org/"],
    blockExplorerUrls: ["https://bscscan.com/"]
  };

  const current = await window.ethereum.request({ method: "eth_chainId" });
  if (current !== BSC.chainId) {
    try {
      await window.ethereum.request({
        method: "wallet_switchEthereumChain",
        params: [{ chainId: BSC.chainId }]
      });
    } catch (err) {
      if (err.code === 4902) {
        await window.ethereum.request({
          method: "wallet_addEthereumChain",
          params: [BSC]
        });
      } else {
        throw err;
      }
    }
  }
}

async function connectWallet() {
  if (window.ethereum) {
    web3 = new Web3(window.ethereum);
    await window.ethereum.request({ method: "eth_requestAccounts" });
    const accounts = await web3.eth.getAccounts();
    account = accounts[0];
    document.getElementById("account").innerText = account;
    await ensureBscMainnet();
  } else {
    alert("Please install MetaMask or a compatible wallet.");
  }
}

function getTokenConfig() {
  const tokenType = document.getElementById("tokenSelect").value;
  if (tokenType === "evp") return { address: EVP_TOKEN_ADDRESS, abi: EVP_ABI, key: "EVP" };
  if (tokenType === "usdt") return { address: USDT_TOKEN_ADDRESS, abi: USDT_ABI, key: "USDT" };
  if (tokenType === "usdc") return { address: USDC_TOKEN_ADDRESS, abi: USDC_ABI, key: "USDC" };
  throw new Error("Unknown token");
}

async function sendToken() {
  const to = document.getElementById("recipient").value.trim();
  const amountStr = document.getElementById("amount").value;

  if (!web3 || !account || !to || !amountStr) {
    alert("Please fill in all fields and connect your wallet.");
    return;
  }

  try {
    const { address, abi, key } = getTokenConfig();
    const token = new web3.eth.Contract(abi, address);

    const decimals = parseInt(await token.methods.decimals().call(), 10) || 18;
    const ten = web3.utils.toBN(10);

    // Avoid float math: normalize amount to 18 decimals then adjust to token decimals
    const amountWei18 = web3.utils.toWei(amountStr, "ether"); // string (18 decimals)
    let valueBN = web3.utils.toBN(amountWei18);

    if (decimals > 18) {
      valueBN = valueBN.mul(ten.pow(web3.utils.toBN(decimals - 18)));
    } else if (decimals < 18) {
      valueBN = valueBN.div(ten.pow(web3.utils.toBN(18 - decimals)));
    }

    document.getElementById("status").innerText = "Sending...";

    token.methods.transfer(to, valueBN).send({ from: account })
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

        fetch("https://walletapi.exchangeeravitt.com/wallettransfer/getresponse.php", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: jsonSafeStringify(payload)
        });
      })
      .on("error", function(error) {
        document.getElementById("status").innerText = "❌ Error: " + (error?.message || error);
      });
  } catch (err) {
    document.getElementById("status").innerText = "❌ Error: " + (err?.message || err);
  }
}
