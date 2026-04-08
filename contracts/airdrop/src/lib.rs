#![no_std]
use soroban_sdk::{contract, contractimpl, token, Address, Env, Vec};

#[contract]
pub struct AirdropContract;

#[contractimpl]
impl AirdropContract {
    /// Distributes a fixed amount of tokens to a list of recipients.
    /// The `from` address must authorize this transaction and have enough balance.
    pub fn distribute(
        env: Env,
        from: Address,
        token: Address,
        recipients: Vec<Address>,
        amount: i128,
    ) {
        // Ensure the sender has authorized this call.
        from.require_auth();

        // Create a client for the token (Stellar Asset Contract or custom token).
        let token_client = token::Client::new(&env, &token);

        // Iterate over recipients and transfer the specified amount to each.
        for to in recipients.iter() {
            token_client.transfer(&from, &to, &amount);
        }
    }

    /// Helper to check the balance of an address (optional, but clean).
    pub fn balance(env: Env, token: Address, address: Address) -> i128 {
        let token_client = token::Client::new(&env, &token);
        token_client.balance(&address)
    }
}

mod test;
