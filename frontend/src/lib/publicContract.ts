import { JsonRpcProvider } from 'ethers'
import { getContract } from './contract'

export function getPublicContract(chainId: number) {
  let rpcUrl: string

  if (chainId === 31337) {
    rpcUrl = 'http://127.0.0.1:8545'
  } else if (chainId === 11155111) {
    rpcUrl =
      import.meta.env.VITE_SEPOLIA_RPC_URL ||
      'https://ethereum-sepolia-rpc.publicnode.com'
  } else {
    throw new Error('Réseau non supporté.')
  }

  const provider = new JsonRpcProvider(rpcUrl, chainId)

  return getContract(provider, chainId)
}