document.addEventListener("DOMContentLoaded", async () => {
  const tokenSaleAddress = "0xF232dBaD524FEc115427C50695D98e68CC69a9b7";
  const tokenSaleABI = [
    {
      "anonymous": false,
      "inputs": [
        { "indexed": true, "internalType": "address", "name": "buyer", "type": "address" },
        { "indexed": false, "internalType": "uint256", "name": "amount", "type": "uint256" },
        { "indexed": false, "internalType": "string", "name": "currency", "type": "string" }
      ],
      "name": "TokensPurchased",
      "type": "event"
    },
    {
      "inputs": [],
      "name": "getCurrentStage",
      "outputs": [{ "internalType": "string", "name": "", "type": "string" }],
      "stateMutability": "view",
      "type": "function"
    },
    {
      "inputs": [{ "internalType": "uint8", "name": "", "type": "uint8" }],
      "name": "getStageDetails",
      "outputs": [
        { "internalType": "uint256", "name": "", "type": "uint256" },
        { "internalType": "uint256", "name": "", "type": "uint256" },
        { "internalType": "uint256", "name": "", "type": "uint256" }
      ],
      "stateMutability": "view",
      "type": "function"
    }
  ];

  const web3 = new Web3(window.ethereum || window.web3.currentProvider);
  const contract = new web3.eth.Contract(tokenSaleABI, tokenSaleAddress);

  const recentList = document.getElementById("recentPurchases");
  const leaderboardList = document.getElementById("leaderboard");
  const stageInfoDiv = document.getElementById("stageInfo");
  const progressBar = document.getElementById("progressBar");

  try {
    const latestBlock = await web3.eth.getBlockNumber();
    const fromBlock = Math.max(latestBlock - 4999, 0);

    const events = await contract.getPastEvents("TokensPurchased", {
      fromBlock,
      toBlock: "latest"
    });

    // Recent Purchases
    const recent = events.slice(-10).reverse();
    for (const ev of recent) {
      const { buyer, amount, currency } = ev.returnValues;
      const li = document.createElement("li");
      li.textContent = `${buyer.slice(0, 6)}...${buyer.slice(-4)} - ${web3.utils.fromWei(amount)} EVP (${currency})`;
      recentList.appendChild(li);
    }

    // Leaderboard
    const buyers = {};
    for (const ev of events) {
      const { buyer, amount } = ev.returnValues;
      if (!buyers[buyer]) buyers[buyer] = web3.utils.toBN(0);
      buyers[buyer] = buyers[buyer].add(web3.utils.toBN(amount));
    }

    const sorted = Object.entries(buyers).sort((a, b) => b[1].sub(a[1]));
    for (const [addr, amt] of sorted.slice(0, 10)) {
      const li = document.createElement("li");
      li.textContent = `${addr.slice(0, 6)}...${addr.slice(-4)} - ${web3.utils.fromWei(amt)} EVP`;
      leaderboardList.appendChild(li);
    }

    // Stage Info
    const currentStage = await contract.methods.getCurrentStage().call();
    stageInfoDiv.textContent = `📈 Current Stage: ${currentStage}`;

    const stageIndex = ["Stage 1", "Stage 2", "Stage 3", "Stage 4"].indexOf(currentStage);
    if (stageIndex !== -1) {
      const [price, cap, sold] = await contract.methods.getStageDetails(stageIndex).call();
      const progressPercent = (sold / cap) * 100;
      progressBar.style.width = `${progressPercent}%`;
      progressBar.textContent = `${progressPercent.toFixed(1)}% sold`;
    }
  } catch (err) {
    console.error("Error fetching analytics:", err);
  }
});