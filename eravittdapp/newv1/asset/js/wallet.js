// Unified wallet for Eravitt (ethers v6). Keeps your modal UX.
let connectedAccount = null;

const Networks = {
  bsc_testnet: {
    chainIdHex: "0x61",
    name: "BSC Testnet (Stable)",
    rpcUrls: ["https://bsc-testnet.publicnode.com"],
    explorer: "https://testnet.bscscan.com",
    currency: { name: "tBNB", symbol: "tBNB", decimals: 18 }
  }
};

const StorageKeys = {
  mode: "eravitt:mode",
  lastEmail: "eravitt:lastEmail",
  keystore: (email)=> `eravitt:keystore:${email.toLowerCase()}`
};

let browserProvider = null;
let jsonRpcProvider = null;
let embeddedWallet = null;

window.addEventListener('DOMContentLoaded', () => {
  const connectButton = document.getElementById('connectWalletBtn');
  const modal = document.getElementById('walletModal');
  const closeModal = document.querySelector('.close');
  const walletOptions = document.querySelectorAll('.wallet-option');
  const walletAddressDisplay = document.getElementById('walletAddress');

  const inappBtn = document.getElementById('createInAppBtn');
  const inappModal = document.getElementById('inappModal');
  const closeInapp = document.querySelector('.close-inapp');
  const inEmail = document.getElementById('inappEmail');
  const inPass = document.getElementById('inappPassword');
  const inCreate = document.getElementById('inappCreateBtn');
  const rEmail = document.getElementById('restoreEmail');
  const rPass = document.getElementById('restorePassword');
  const rBtn = document.getElementById('inappRestoreBtn');
  const inStatus = document.getElementById('inappStatus');

  initProviders();

  connectButton.onclick = () => modal.style.display = 'block';
  closeModal.onclick = () => modal.style.display = 'none';
  window.onclick = (e) => { if (e.target === modal) modal.style.display = 'none'; };

  inappBtn.onclick = ()=> inappModal.style.display = 'block';
  closeInapp.onclick = ()=> inappModal.style.display = 'none';
  window.addEventListener('click', (e)=>{ if(e.target===inappModal) inappModal.style.display='none'; });

  walletOptions.forEach(option => {
    option.addEventListener('click', async function () {
      const wallet = this.getAttribute('data-wallet');
      try {
        if (wallet === 'metamask') {
          await ensureTestnetInWallet();
          await connectExternal(window.ethereum);
        } else if (wallet === 'walletconnect') {
          const provider = await connectWalletConnect();
          await ensureTestnetInWallet(provider);
          await connectExternal(provider);
        }
        displayWalletAddress(connectedAccount);
        modal.style.display = 'none';
      } catch (err) {
        console.error('Connect failed', err);
        alert('Connection failed: ' + (err?.message || err));
      }
    });
  });

  inCreate.onclick = async ()=>{
    try{
      if(!inEmail.value || !inPass.value || inPass.value.length<8) { alert('Enter email and 8+ char password'); return; }
      const w = ethers.Wallet.createRandom();
      const enc = await w.encrypt(inPass.value);
      localStorage.setItem(StorageKeys.keystore(inEmail.value), enc);
      localStorage.setItem(StorageKeys.lastEmail, inEmail.value);
      localStorage.setItem(StorageKeys.mode, "embedded");
      embeddedWallet = w.connect(jsonRpcProvider);
      connectedAccount = w.address;
      displayWalletAddress(connectedAccount);
      inStatus.textContent = 'Embedded wallet created: ' + w.address;
      inappModal.style.display = 'none';
    }catch(e){ alert('Create failed: '+(e?.message||e)); }
  };

  rBtn.onclick = async ()=>{
    try{
      if(!rEmail.value || !rPass.value){ alert('Enter email and password'); return; }
      const json = localStorage.getItem(StorageKeys.keystore(rEmail.value));
      if(!json) { alert('No keystore for this email on this device'); return; }
      const w = await ethers.Wallet.fromEncryptedJson(json, rPass.value);
      embeddedWallet = w.connect(jsonRpcProvider);
      localStorage.setItem(StorageKeys.lastEmail, rEmail.value);
      localStorage.setItem(StorageKeys.mode, "embedded");
      connectedAccount = w.address;
      displayWalletAddress(connectedAccount);
      inStatus.textContent = 'Embedded wallet unlocked: ' + w.address;
      inappModal.style.display = 'none';
    }catch(e){ alert('Unlock failed: '+(e?.message||e)); }
  };

  function displayWalletAddress(address) {
    walletAddressDisplay.textContent = 'Connected: ' + address;
  }
});

function initProviders(){
  jsonRpcProvider = new ethers.JsonRpcProvider(Networks.bsc_testnet.rpcUrls[0], 97);
}

async function ensureTestnetInWallet(extProvider){
  const eth = extProvider || window.ethereum;
  if(!eth) return;
  try{
    await eth.request({ method: 'wallet_addEthereumChain', params: [{
      chainId: Networks.bsc_testnet.chainIdHex,
      chainName: Networks.bsc_testnet.name,
      nativeCurrency: Networks.bsc_testnet.currency,
      rpcUrls: Networks.bsc_testnet.rpcUrls,
      blockExplorerUrls: [Networks.bsc_testnet.explorer]
    }]});
  }catch(e){}
}

async function connectExternal(eip1193){
  if(!eip1193) throw new Error("No external wallet provider found");
  const accounts = await eip1193.request({ method: 'eth_requestAccounts' });
  const bp = new ethers.BrowserProvider(eip1193, "any");
  browserProvider = bp;
  const signer = await bp.getSigner();
  connectedAccount = accounts[0] || await signer.getAddress();
  eip1193.on?.('accountsChanged', async ()=>{
    const s = await bp.getSigner(); connectedAccount = await s.getAddress();
  });
  eip1193.on?.('chainChanged', async ()=>{
    const s = await bp.getSigner(); connectedAccount = await s.getAddress();
  });
  localStorage.setItem(StorageKeys.mode, "external");
  return connectedAccount;
}

async function connectWalletConnect(){
  const provider = new WalletConnectProvider.default({
    rpc: { 97: 'https://bsc-testnet.publicnode.com' },
    chainId: 97
  });
  await provider.enable();
  return provider;
}

async function ERV_getProvider(){
  if (browserProvider) return browserProvider;
  return jsonRpcProvider;
}
async function ERV_getSigner(){
  if (browserProvider) return await browserProvider.getSigner();
  if (embeddedWallet) return embeddedWallet.connect(jsonRpcProvider);
  throw new Error("No signer available. Connect a wallet or create/unlock in-app wallet.");
}
async function ERV_getAddress(){
  try{ const s = await ERV_getSigner(); return await s.getAddress(); }catch{return null;}
}
