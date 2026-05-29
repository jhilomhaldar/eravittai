document.addEventListener('DOMContentLoaded', async () => {
  const buyBtn = document.getElementById('buyBtn');
  const amountInput = document.getElementById('amount');
  const currencySelect = document.getElementById('currency');

  const iface = new ethers.Interface(CONFIG.abi.tokenSale);

  buyBtn.addEventListener('click', async () => {
    try{
      const amount = parseFloat(amountInput.value);
      const currency = currencySelect.value;
      if (!amount || isNaN(amount)) { alert('Enter a valid amount.'); return; }

      const signer = await ERV_getSigner();
      const buyer = await signer.getAddress();
      const sale = new ethers.Contract(CONFIG.addresses.tokenSale, CONFIG.abi.tokenSale, signer);

      let receipt;
      if (currency === 'BNB') {
        const value = ethers.parseEther(String(amount));
        const tx = await sale.buyWithBNB({ value });
        receipt = await tx.wait();
      } else {
        const tokenAddr = currency === 'USDT' ? CONFIG.addresses.usdt : CONFIG.addresses.usdc;
        const erc20 = new ethers.Contract(tokenAddr, CONFIG.abi.erc20, signer);
        const decimals = await erc20.decimals();
        const scaled = ethers.parseUnits(String(amount), decimals);

        const allowance = await erc20.allowance(buyer, CONFIG.addresses.tokenSale);
        if (allowance < scaled) {
          const txA = await erc20.approve(CONFIG.addresses.tokenSale, scaled);
          await txA.wait();
        }

        const fn = currency === 'USDT' ? sale.buyWithUSDT : sale.buyWithUSDC;
        const tx = await fn(scaled);
        receipt = await tx.wait();
      }

      let decoded = null;
      for(const log of receipt.logs){
        try{
          if (log.address.toLowerCase() !== CONFIG.addresses.tokenSale.toLowerCase()) continue;
          const parsed = iface.parseLog(log);
          if (parsed && parsed.name === 'TokensPurchased') {
            decoded = {
              buyer: String(parsed.args.buyer ?? parsed.args[0]),
              amount: (parsed.args.amount ?? parsed.args[1])?.toString?.() || String(parsed.args[1]),
              currency: String(parsed.args.currency ?? parsed.args[2])
            };
            break;
          }
        }catch{}
      }

      const lines = [];
      lines.push(`✅ Success`);
      lines.push(`Tx: ${CONFIG.explorerTx(receipt.transactionHash)}`);
      lines.push(`Block: ${receipt.blockNumber}`);
      lines.push(`Buyer: ${buyer}`);
      if (decoded){
        lines.push(`--- Event ---`);
        lines.push(`Buyer: ${decoded.buyer}`);
        lines.push(`Tokens Minted (raw): ${decoded.amount}`);
        lines.push(`Currency: ${decoded.currency}`);
      }
      alert(lines.join('\n'));
    }catch(err){
      console.error(err);
      alert(`❌ Purchase failed: ${err?.shortMessage || err?.message || err}`);
    }
  });
});
