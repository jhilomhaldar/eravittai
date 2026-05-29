const $ = (q)=>document.querySelector(q);

const apiBase = window.__API_BASE__ || ""; // same origin
const els = {
  address: $("#address"),
  connect: $("#btn-connect"),
  copy: $("#btn-copy"),
  asset: $("#asset"),
  check: $("#btn-check"),
  status: $("#status"),
  result: $("#result"),
  outToken: $("#out-token"),
  outBalance: $("#out-balance"),
  outDecimals: $("#out-decimals"),
  outRawHex: $("#out-rawhex"),
  outTokenAddr: $("#out-tokenaddr"),
  outNetwork: $("#out-network")
};

async function connectWallet(){
  if(!window.ethereum){
    toast("No wallet found. Install MetaMask or a compatible wallet.");
    return;
  }
  const accs = await window.ethereum.request({ method: "eth_requestAccounts" });
  els.address.value = accs[0];
  toast("Wallet connected.");
}

function toast(msg){
  els.status.textContent = msg;
  setTimeout(()=> els.status.textContent = "", 4000);
}

function hexToBigInt(hex){
  if (hex.startsWith("0x") || hex.startsWith("0X")) return BigInt(hex);
  return BigInt("0x" + hex);
}

// Format BigInt balance using decimals -> string (exact, no floating error)
function formatUnits(rawHex, decimals){
  const raw = hexToBigInt(rawHex);
  const d = Number(decimals);
  const tenPow = BigInt(10) ** BigInt(d);
  const whole = raw / tenPow;
  const frac = raw % tenPow;

  if (d === 0) return whole.toString();

  // Pad fractional part with leading zeros up to decimals
  let fracStr = frac.toString();
  if (fracStr.length < d) fracStr = "0".repeat(d - fracStr.length) + fracStr;

  // Trim trailing zeros for a cleaner look (but keep at least 1 digit if there is any fractional part)
  fracStr = fracStr.replace(/0+$/, "");
  if (fracStr.length === 0) return whole.toString();
  return `${whole.toString()}.${fracStr}`;
}

async function showBalance(){
  const addr = els.address.value.trim();
  const token = els.asset.value;
  if(!/^0x[a-fA-F0-9]{40}$/.test(addr)){
    toast("Enter a valid wallet address (0x...) or connect.");
    return;
  }
  els.status.textContent = "Fetching...";
  els.result.classList.add("hidden");
  try{
    const url = `https://walletapi.exchangeeravitt.com/walletbalance/testnet/api/get_balance.php?address=${addr}&token=${token}`;
    const res = await fetch(url);
    const data = await res.json();
    if(!res.ok){
      throw new Error(data?.error || "API error");
    }

    // Compute human-readable using JS BigInt
    const formatted = formatUnits(data.rawHex, data.decimals);

    els.outToken.textContent = data.token;
    els.outBalance.textContent = formatted;
    els.outDecimals.textContent = data.decimals;
    els.outRawHex.textContent = data.rawHex;
    els.outTokenAddr.textContent = data.tokenAddress;
    els.outNetwork.textContent = data.network;
    els.result.classList.remove("hidden");
    els.status.textContent = "Done.";
  }catch(e){
    els.status.textContent = "";
    toast(e.message || "Something went wrong");
  }
}

function copyAddress(){
  const val = els.address.value.trim();
  if(!val) return;
  navigator.clipboard.writeText(val).then(()=> toast("Address copied"));
}

els.connect.addEventListener("click", connectWallet);
els.copy.addEventListener("click", copyAddress);
els.check.addEventListener("click", showBalance);

// Auto-fill last used address
(function(){
  try{
    const last = localStorage.getItem("lastAddr");
    if(last) els.address.value = last;
  }catch{}
})();

// Persist address
els.address.addEventListener("input", ()=> {
  try{ localStorage.setItem("lastAddr", els.address.value.trim()); }catch{}
});
