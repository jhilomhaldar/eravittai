(function (window, document) {

  async function refreshAnalytics() {

    try {

      const web3 = CONTRACTS.getReadOnlyWeb3();
      const contract = CONTRACTS.getTokenSaleContract(web3);

      const recentList = document.getElementById("recentPurchases");
      const leaderboardList = document.getElementById("leaderboard");
      const stageInfoDiv = document.getElementById("stageInfo");
      const progressBar = document.getElementById("progressBar");

      if (recentList) recentList.innerHTML = "";
      if (leaderboardList) leaderboardList.innerHTML = "";

      const latestBlock = await web3.eth.getBlockNumber();
      const fromBlock = Math.max(latestBlock - 5000, 0);

      const events = await contract.getPastEvents("TokensPurchased", {
        fromBlock: fromBlock,
        toBlock: "latest"
      });

      const recent = events.slice(-10).reverse();

      for (let ev of recent) {

        const buyer = ev.returnValues.buyer;
        const amount = ev.returnValues.amount;
        const currency = ev.returnValues.currency;

        const li = document.createElement("li");

        const evp = web3.utils.fromWei(amount.toString(), "ether");

        li.textContent =
          buyer.slice(0, 6) +
          "..." +
          buyer.slice(-4) +
          " - " +
          parseFloat(evp).toFixed(2) +
          " EVP (" +
          currency +
          ")";

        if (recentList) recentList.appendChild(li);

      }

      const buyers = {};

      for (let ev of events) {

        const buyer = ev.returnValues.buyer;
        const amount = web3.utils.toBN(ev.returnValues.amount);

        if (!buyers[buyer]) buyers[buyer] = web3.utils.toBN(0);

        buyers[buyer] = buyers[buyer].add(amount);

      }

      const sorted = Object.entries(buyers)
        .sort((a, b) => b[1].sub(a[1]));

      const top10 = sorted.slice(0, 10);

      for (let row of top10) {

        const addr = row[0];
        const amt = row[1];

        const li = document.createElement("li");

        li.textContent =
          addr.slice(0, 6) +
          "..." +
          addr.slice(-4) +
          " - " +
          parseFloat(web3.utils.fromWei(amt)).toFixed(2) +
          " EVP";

        if (leaderboardList) leaderboardList.appendChild(li);

      }

      const stage = await contract.methods.getCurrentStage().call();

      if (stageInfoDiv) {
        stageInfoDiv.textContent = "📈 Current Stage: " + stage;
      }

      const stageIndex =
        ["Stage 1", "Stage 2", "Stage 3", "Stage 4"]
        .indexOf(stage);

      if (stageIndex !== -1) {

        const details =
          await contract.methods.getStageDetails(stageIndex).call();

        const cap = details[1];
        const sold = details[2];

        const percent = (sold / cap) * 100;

        if (progressBar) {

          progressBar.style.width = percent + "%";
          progressBar.textContent = percent.toFixed(1) + "% sold";

        }

      }

    } catch (err) {

      console.error("Analytics error:", err);

    }

  }

  document.addEventListener("DOMContentLoaded", function () {

    refreshAnalytics();

    setInterval(refreshAnalytics, 30000);

  });

  window.refreshAnalytics = refreshAnalytics;

})(window, document);