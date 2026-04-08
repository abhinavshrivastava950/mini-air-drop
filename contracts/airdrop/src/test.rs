#![cfg(test)]
use super::{AirdropContract, AirdropContractClient};
use soroban_sdk::{testutils::Address as _, token, vec, Address, Env};

#[test]
fn test_distribute() {
    let env = Env::default();
    env.mock_all_auths();

    // Register the contract
    let contract_id = env.register(AirdropContract, ());
    let client = AirdropContractClient::new(&env, &contract_id);

    // Create test addresses
    let from = Address::generate(&env);
    let recipient1 = Address::generate(&env);
    let recipient2 = Address::generate(&env);
    let recipient3 = Address::generate(&env);

    // Register a mock token contract (SAC)
    let token_admin = Address::generate(&env);
    let token_id = env.register_stellar_asset_contract_v2(token_admin.clone());
    let token_client = token::Client::new(&env, &token_id.address());
    let token_admin_client = token::StellarAssetClient::new(&env, &token_id.address());

    // Mint some tokens to the sender
    token_admin_client.mint(&from, &1000);
    assert_eq!(token_client.balance(&from), 1000);

    // Prepare distribution
    let recipients = vec![&env, recipient1.clone(), recipient2.clone(), recipient3.clone()];
    let amount = 100;

    // Distribute
    client.distribute(&from, &token_id.address(), &recipients, &amount);

    // Verify balances
    assert_eq!(token_client.balance(&from), 700);
    assert_eq!(token_client.balance(&recipient1), 100);
    assert_eq!(token_client.balance(&recipient2), 100);
    assert_eq!(token_client.balance(&recipient3), 100);
}

#[test]
#[should_panic]
fn test_insufficient_balance() {
    let env = Env::default();
    env.mock_all_auths();

    let contract_id = env.register(AirdropContract, ());
    let client = AirdropContractClient::new(&env, &contract_id);

    let from = Address::generate(&env);
    let token_admin = Address::generate(&env);
    let token_id = env.register_stellar_asset_contract_v2(token_admin.clone());
    let token_client = token::Client::new(&env, &token_id.address());
    let token_admin_client = token::StellarAssetClient::new(&env, &token_id.address());

    // Mint only 50 tokens
    token_admin_client.mint(&from, &50);

    let recipients = vec![&env, Address::generate(&env)];
    let amount = 100;

    // This should panic because 100 > 50
    client.distribute(&from, &token_id.address(), &recipients, &amount);
}
