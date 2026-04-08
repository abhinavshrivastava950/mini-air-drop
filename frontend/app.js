import {
  TransactionBuilder,
  Networks,
  Asset,
  Operation,
  Horizon
} from '@stellar/stellar-sdk';
import { isConnected, requestAccess, getAddress, signTransaction } from '@stellar/freighter-api';

const horizonServer = new Horizon.Server('https://horizon-testnet.stellar.org');
const networkPassphrase = Networks.TESTNET;

let userPublicKey = '';

// DOM Elements
const connectBtn = document.getElementById('connectBtn');
const startAirdropBtn = document.getElementById('startAirdropBtn');
const addressContainer = document.getElementById('addressContainer');
const addAddressBtn = document.getElementById('addAddressBtn');
const amountInput = document.getElementById('amountInput');
const statusList = document.getElementById('statusList');
const feedbackBanner = document.getElementById('feedbackBanner');
const feedbackIcon = document.getElementById('feedbackIcon');
const feedbackText = document.getElementById('feedbackText');
const summaryStats = document.getElementById('summaryStats');
const totalSentEl = document.getElementById('totalSent');
const overallProgressEl = document.getElementById('overallProgress');

// -- UI Management --
function createAddressBox(initialValue = '') {
    if (!addressContainer) return null;

    const div = document.createElement('div');
    div.className = 'address-box flex gap-2 status-item';
    div.innerHTML = `
        <input type="text" class="recipient-input w-full p-3 rounded-xl bg-slate-900/50 border border-white/5 focus:border-blue-500/50 outline-none transition-all text-sm font-mono placeholder:text-slate-600 text-white" placeholder="Stellar Address (G...)" value="${initialValue}">
        <button class="remove-address p-3 rounded-xl bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-all">
            <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-trash-2"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/><line x1="10" x2="10" y1="11" y2="17"/><line x1="14" x2="14" y1="11" y2="17"/></svg>
        </button>
    `;
    
    const removeBtn = div.querySelector('.remove-address');
    removeBtn.addEventListener('click', () => {
        if (document.querySelectorAll('.address-box').length > 1) {
            div.remove();
        } else {
            div.querySelector('input').value = '';
        }
    });

    addressContainer.appendChild(div);
    div.querySelector('input').focus();
    return div;
}

if (addAddressBtn) {
    addAddressBtn.addEventListener('click', () => createAddressBox());
}

// -- Wallet Logic --
async function connectWallet() {
  try {
    showFeedback('Connecting to Freighter...', 'info');

    const connectedState = await isConnected();
    if (connectedState?.error) {
      showFeedback(`Freighter error: ${connectedState.error}`, 'error');
      return;
    }

    if (!connectedState?.isConnected) {
      const accessResult = await requestAccess();
      if (accessResult?.error) {
        showFeedback(`Freighter: ${accessResult.error}`, 'error');
        return;
      }
    }
    
    const { address, error: addressError } = await getAddress();
    if (addressError) {
        showFeedback(`Wallet error: ${addressError}`, 'error');
        return;
    }

    if (address) {
      userPublicKey = address;
      updateWalletUI();
      showFeedback('Connected!', 'success');
    }
  } catch (err) {
    console.error('Connection Exception:', err);
    showFeedback('Connection failed: ' + (err.message || 'Error'), 'error');
  }
}

function updateWalletUI() {
    connectBtn.innerHTML = `
        <div class="w-1.5 h-1.5 rounded-full bg-emerald-500"></div>
        ${userPublicKey.slice(0, 4)}...${userPublicKey.slice(-4)}
    `;
    connectBtn.classList.add('bg-emerald-500/10', 'border-emerald-500/20', 'text-emerald-400');
}

// -- Airdrop Logic --
async function startAirdrop() {
    if (!userPublicKey) {
        showFeedback('Please connect your wallet first.', 'error');
        return;
    }

    const inputs = document.querySelectorAll('.recipient-input');
    const rawAddresses = Array.from(inputs).map(i => i.value.trim()).filter(a => a !== '');
    const amount = parseFloat(amountInput.value);

    if (rawAddresses.length === 0) {
        showFeedback('Please enter at least one recipient.', 'error');
        return;
    }

    if (isNaN(amount) || amount <= 0) {
        showFeedback('Please enter a valid amount.', 'error');
        return;
    }

    const invalidAddresses = rawAddresses.filter((address) => !/^G[A-Z2-7]{55}$/.test(address));
    if (invalidAddresses.length > 0) {
        showFeedback(`Invalid Stellar address: ${invalidAddresses[0]}`, 'error');
        return;
    }

    setLoading(true);
    statusList.innerHTML = '';
    summaryStats.classList.remove('hidden');
    totalSentEl.innerText = '0 XLM';
    overallProgressEl.style.width = '0%';
    
    const total = rawAddresses.length;

    try {
        showFeedback(`Initiating airdrop to ${total} recipients...`, 'info');
        
        const CHUNK_SIZE = 10;
        for (let i = 0; i < rawAddresses.length; i += CHUNK_SIZE) {
            const chunk = rawAddresses.slice(i, i + CHUNK_SIZE);
            await processChunk(chunk, amount, i, total);
        }

        showFeedback(`Airdrop completed! All chunks processed.`, 'success');
    } catch (err) {
        console.error(err);
        showFeedback('Airdrop failed: ' + (err.message || 'Unknown error'), 'error');
    } finally {
        setLoading(false);
    }
}

async function processChunk(recipients, amount, startIndex, total) {
    recipients.forEach((addr, idx) => {
        addStatusItem(addr, 'Pending', startIndex + idx);
    });

    try {
        const amountFixed = amount.toFixed(7);
        const sourceAccount = await horizonServer.loadAccount(userPublicKey);

        const txBuilder = new TransactionBuilder(sourceAccount, {
            fee: (100 * recipients.length).toString(),
            networkPassphrase
        });

        recipients.forEach((recipient) => {
            txBuilder.addOperation(
                Operation.payment({
                    destination: recipient,
                    asset: Asset.native(),
                    amount: amountFixed
                })
            );
        });

        const tx = txBuilder.setTimeout(60).build();

        const signedResult = await signTransaction(tx.toXDR(), {
            networkPassphrase,
            address: userPublicKey
        });

        if (signedResult?.error) {
            throw new Error(signedResult.error);
        }
        
        const signedXdr = signedResult.signedTxXdr || signedResult.signedTx || signedResult;
        const signedTx = TransactionBuilder.fromXDR(signedXdr, networkPassphrase);
        const response = await horizonServer.submitTransaction(signedTx);

        if (response.successful) {
            recipients.forEach((_, idx) => {
                updateStatusItem(startIndex + idx, 'Success');
            });
            updateSummary(startIndex + recipients.length, total, amount * recipients.length);
        } else {
            throw new Error('Transaction failed on-chain.');
        }

    } catch (err) {
        recipients.forEach((_, idx) => {
            updateStatusItem(startIndex + idx, 'Error');
        });
        throw err;
    }
}

// -- UI Helpers --
function addStatusItem(address, status, index) {
    const item = document.createElement('div');
    item.id = `status-item-${index}`;
    item.className = 'status-item flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/5';
    item.innerHTML = `
        <div class="flex items-center gap-3">
            <div class="w-8 h-8 rounded-full bg-slate-800 flex items-center justify-center text-[10px] font-bold text-slate-400">
                ${index + 1}
            </div>
            <div class="flex flex-col">
                <span class="text-xs font-mono text-slate-300">${address.slice(0, 10)}...${address.slice(-6)}</span>
            </div>
        </div>
        <span class="status-tag tag-pending">${status}</span>
    `;
    statusList.appendChild(item);
    item.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function updateStatusItem(index, status) {
    const item = document.getElementById(`status-item-${index}`);
    if (!item) return;
    const tag = item.querySelector('.status-tag');
    tag.innerText = status;
    tag.className = `status-tag tag-${status.toLowerCase()}`;
}

function updateSummary(idx, total, amountAdded) {
    const currentTotal = parseFloat(totalSentEl.innerText) || 0;
    totalSentEl.innerText = (currentTotal + amountAdded).toFixed(2) + ' XLM';
    const progress = (idx / total) * 100;
    overallProgressEl.style.width = `${progress}%`;
}

function setLoading(isLoading) {
    const btn = startAirdropBtn;
    const loader = btn.querySelector('.loader');
    const text = btn.querySelector('span');
    
    if (isLoading) {
        loader.classList.remove('hidden');
        text.innerText = 'Sending...';
        btn.disabled = true;
    } else {
        loader.classList.add('hidden');
        text.innerText = 'Initiate Airdrop';
        btn.disabled = false;
    }
}

function showFeedback(message, type) {
  feedbackBanner.classList.remove('hidden', 'bg-emerald-500/10', 'border-emerald-500/20', 'text-emerald-400', 'bg-red-500/10', 'border-red-500/20', 'text-red-400', 'bg-blue-500/10', 'border-blue-500/20', 'text-blue-400');
  
  if (type === 'success') {
    feedbackBanner.classList.add('bg-emerald-500/10', 'border-emerald-500/20', 'text-emerald-400');
    feedbackIcon.innerText = '✅';
  } else if (type === 'error') {
    feedbackBanner.classList.add('bg-red-500/10', 'border-red-500/20', 'text-red-400');
    feedbackIcon.innerText = '⚠️';
  } else {
    feedbackBanner.classList.add('bg-blue-500/10', 'border-blue-500/20', 'text-blue-400');
    feedbackIcon.innerText = 'ℹ️';
  }
  feedbackText.innerText = message;
}

// -- Listeners --
if (connectBtn) {
    connectBtn.addEventListener('click', connectWallet);
}
if (startAirdropBtn) {
    startAirdropBtn.addEventListener('click', startAirdrop);
}
// Initialize with one box
document.addEventListener('DOMContentLoaded', () => {
    if (addressContainer && addressContainer.children.length === 0) {
        createAddressBox();
    }
});
