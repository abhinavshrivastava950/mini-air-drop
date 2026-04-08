# Mini Airdrop | Stellar Multi-send Tool

Mini Airdrop is a decentralized application built on the Stellar network that enables users to distribute XLM to multiple recipients in a single, efficient transaction flow. Designed with a premium glassmorphism aesthetic, it provides a seamless experience for token distribution.

## 🚀 Project Vision
To empower developers and community managers with a lightweight, secure, and visually stunning tool for token airdrops on Stellar, reducing the friction of multiple manual transactions.

## ✨ Key Features
- **Efficient Multi-send**: Distribute XLM to dozens of addresses in batches.
- **Modern UI/UX**: Premium glassmorphism design with smooth micro-animations.
- **Real-time Tracking**: Monitor the status of each payment (Pending, Success, Error) as it processed.
- **Freighter Integration**: Securely connect and sign transactions using the Freighter wallet.
- **On-chain Validation**: Ensures addresses are valid and transactions are confirmed on the Stellar Testnet.

## 🔗 Deployed Smartcontract Details
While the current frontend utilizes automated transaction batching via the Stellar SDK for native XLM distribution, a Soroban smart contract has been developed for advanced token distribution logic.

- **Contract ID**: `CB2VUU73R6X...WPSOWU`
- **Transaction Hash**: `726afc64f2f3966bf35de4fa0504e1562bb26cde5bf735c3630baaf911f49ddc`
- **Block Explorer**: [View on Stellar.Expert](https://stellar.expert/explorer/testnet/tx/726afc64f2f3966bf35de4fa0504e1562bb26cde5bf735c3630baaf911f49ddc)

![Blockexplorer Screenshot](docs/Screenshot%20From%202026-04-07%2022-51-38.png)

## 📸 UI Screenshots
### Main Dashboard
![Dashboard](docs/Screenshot%20From%202026-04-07%2023-31-09.png)

### Airdrop in Progress
![In Progress](docs/Screenshot%20From%202026-04-07%2023-30-48.png)

## 🛠 Project Setup Guide

### Prerequisites
- Node.js (v18+)
- Rust & Soroban CLI (for contract development)
- Freighter Wallet extension

### Installation
1. **Clone the repository**:
   ```bash
   git clone <repository-url>
   cd mini-airdrop
   ```

2. **Backend (Contract)**:
   ```bash
   cd contracts/airdrop
   cargo build --target wasm32-unknown-unknown --release
   ```

3. **Frontend**:
   ```bash
   cd ../../frontend
   npm install
   ```

### Running Locally
1. Start the frontend development server:
   ```bash
   npm run dev
   ```
2. Open `http://localhost:5173` in your browser.
3. Connect your Freighter wallet (ensure it's set to Testnet).
4. Enter recipient addresses and amounts, then click **Initiate Airdrop**.

## 📅 Future Scope
- **Custom Token Support**: Extend the tool to support any Soroban-based token.
- **CSV Upload**: Allow users to upload a list of addresses and amounts via CSV.
- **Airdrop Scheduling**: Implement time-locked airdrops via smart contracts.
- **Advanced Analytics**: On-chain dashboard for tracking historical distribution campaigns.

---
Made with ❤️ for RiseIn
