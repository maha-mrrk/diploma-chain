
import type { EventLog } from 'ethers'
import { getPublicContract } from './publicContract'
import { getDeploymentBlock } from './config'

export async function findDiplomaByHash(
  hash: string,
  chainId: number
): Promise<string | null> {

  const contract = getPublicContract(chainId)

  const exists = await contract.hashExists(hash)

  if (!exists) {
    return null
  }

  const events = await contract.queryFilter(
    contract.filters.Issued(),
    getDeploymentBlock(chainId)
  )

  for (const event of events) {
    const log = event as EventLog

    if (
      String(log.args.diplomaHash).toLowerCase() ===
      hash.toLowerCase()
    ) {
      return log.args.diplomaId.toString()
    }
  }

  throw new Error(
    'Hash enregistré, mais événement d’émission introuvable.'
  )
}
