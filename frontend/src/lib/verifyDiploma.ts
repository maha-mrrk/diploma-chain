
import type { EventLog } from 'ethers'
import { getPublicContract } from './publicContract'
import { getDeploymentBlock } from './config'
import { isBytes32 } from './hash'
import { STATUS } from './enums'

export interface VerificationResult {
  status: 'valid' | 'invalid' | 'revoked'
  message: string
  issuer?: string
  issuedAt?: number
  revokedAt?: number
  reason?: string
}

export async function verifyDiploma(
  id: string,
  hash: string,
  chainId: number
): Promise<VerificationResult> {

  if (!/^\d+$/.test(id) || BigInt(id) === 0n) {
    throw new Error('Identifiant de diplôme invalide.')
  }

  if (!isBytes32(hash)) {
    throw new Error('Hash invalide.')
  }

  const contract = getPublicContract(chainId)

  const result = await contract.verify(id, hash)
  const status = Number(result[3])

  if (status === STATUS.None) {
    return {
      status: 'invalid',
      message: 'Ce diplôme est introuvable.'
    }
  }

  const diploma = await contract.diplomas(id)

  if (diploma.hash.toLowerCase() !== hash.toLowerCase()) {
    return {
      status: 'invalid',
      message: 'Le hash ne correspond pas au diplôme enregistré.'
    }
  }

  if (status === STATUS.Revoked) {

    const events = await contract.queryFilter(
      contract.filters.Revoked(id),
      getDeploymentBlock(chainId)
    )

    const lastEvent = events.at(-1) as EventLog | undefined
    const block = lastEvent ? await lastEvent.getBlock() : null

    return {
      status: 'revoked',
      message: 'Ce diplôme a été révoqué.',
      issuer: result[1],
      issuedAt: Number(result[2]),
      reason: diploma.revocationReason,
      revokedAt: block?.timestamp
    }
  }

  if (result[0]) {
    return {
      status: 'valid',
      message: 'Ce diplôme est authentique et valide.',
      issuer: result[1],
      issuedAt: Number(result[2])
    }
  }

  return {
    status: 'invalid',
    message: 'Ce diplôme est invalide.'
  }
}
