
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { hashFile, isPdf, isBytes32 } from '../lib/hash'
import { findDiplomaByHash } from '../lib/findDiploma'
import {
  verifyDiploma,
  type VerificationResult
} from '../lib/verifyDiploma'
import QRScanner from '../components/QRScanner'

export default function Verify() {

  const [params] = useSearchParams()

  const [id, setId] = useState(params.get('id') || '')
  const [hash, setHash] = useState(params.get('hash') || '')

  const [chainId, setChainId] = useState(
    Number(params.get('chainId') || 11155111)
  )

  const [mode, setMode] = useState<'pdf' | 'qr' | 'manual'>(
    params.has('hash') ? 'manual' : 'pdf'
  )

  const [fileName, setFileName] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const [result, setResult] =
    useState<VerificationResult | null>(null)

  
    async function verify(
        diplomaId: string,
        diplomaHash: string,
        network: number
    ) {
        setLoading(true)
        setError('')
        setResult(null)
    
        try {
        let resolvedId = diplomaId
    
        if (!resolvedId) {
            const foundId = await findDiplomaByHash(
            diplomaHash,
            network
            )
    
            if (!foundId) {
            setResult({
                status: 'invalid',
                message: 'Ce document ne correspond à aucun diplôme enregistré.'
            })
    
            return
            }
    
            resolvedId = foundId
            setId(foundId)
        }
    
        const response = await verifyDiploma(
            resolvedId,
            diplomaHash,
            network
        )
    
        setResult(response)
    
        } catch (err) {
        setError(
            err instanceof Error
            ? err.message
            : 'Impossible de vérifier le diplôme.'
        )
        } finally {
        setLoading(false)
        }
    }
  

  useEffect(() => {

    const initialId = params.get('id')
    const initialHash = params.get('hash')
    const network = Number(
      params.get('chainId') || 11155111
    )

    if (initialId && initialHash) {
      void verify(initialId, initialHash, network)
    }

  }, [params])

  async function handleFile(file: File | undefined) {

    if (!file) return

    setError('')
    setResult(null)
    setHash('')
    setFileName('')

    if (!isPdf(file)) {
      setError('Veuillez sélectionner un fichier PDF.')
      return
    }

    setLoading(true)

    try {

      const header = await file.slice(0, 5).text()

      if (header !== '%PDF-') {
        throw new Error('Le fichier sélectionné est invalide.')
      }

      const calculatedHash = await hashFile(file)

      setHash(calculatedHash)
      setFileName(file.name)

    } catch (err) {

      setError(
        err instanceof Error
          ? err.message
          : 'Impossible de lire le fichier.'
      )

    } finally {
      setLoading(false)
    }
  }

  function handleScan(value: string) {

    try {

      const url = new URL(value)

      const scannedId = url.searchParams.get('id')
      const scannedHash = url.searchParams.get('hash')

      const network = Number(
        url.searchParams.get('chainId') || chainId
      )

      if (
        !scannedId ||
        !scannedHash ||
        !isBytes32(scannedHash)
      ) {
        throw new Error('QR code non reconnu.')
      }

      setId(scannedId)
      setHash(scannedHash)
      setChainId(network)
      setMode('manual')

      void verify(scannedId, scannedHash, network)

    } catch {

      setMode('manual')
      setHash('')
      setResult(null)
      setError('Ce QR code ne correspond pas à un diplôme.')

    }
  }

  function changeMode(newMode: 'pdf' | 'qr' | 'manual') {
    setMode(newMode)
    setError('')
    setResult(null)
    setHash('')
    setFileName('')
  }

  function formatDate(timestamp: number) {
    return new Date(timestamp * 1000)
      .toLocaleDateString('fr-FR')
  }

  return (

    <section className="verify-page">

      <div className="verify-heading">
        <span className="verify-eyebrow">
          DIPLOMA CHAIN
        </span>

        <h1>Vérifier un diplôme</h1>

        <p>
          Vérifiez l'authenticité d'un diplôme
          grâce à la technologie blockchain.
        </p>

        <small>
          Aucun compte ni portefeuille nécessaire.
        </small>
      </div>

      <div className="verify-panel">

        <div className="verify-tabs">

          <button
            className={mode === 'pdf' ? 'active' : ''}
            onClick={() => changeMode('pdf')}
            disabled={loading}
          >
            Importer PDF
          </button>

          <button
            className={mode === 'qr' ? 'active' : ''}
            onClick={() => changeMode('qr')}
            disabled={loading}
          >
            Scanner QR
          </button>

          <button
            className={mode === 'manual' ? 'active' : ''}
            onClick={() => changeMode('manual')}
            disabled={loading}
          >
            Saisie manuelle
          </button>

        </div>

        <div className="verify-fields">

          <label htmlFor="network">Réseau blockchain</label>

          <select
            id="network"
            value={chainId}
            disabled={loading}
            onChange={e => {
              setChainId(Number(e.target.value))
              setResult(null)
            }}
          >
            <option value={11155111}>Sepolia</option>
            <option value={31337}>Hardhat Local</option>
          </select>

          {mode !== 'qr' && (

            <>
              <label htmlFor="diploma-id">
                 Identifiant du diplôme (facultatif)
              </label>

              <input
                id="diploma-id"
                type="text"
                inputMode="numeric"
                placeholder="Exemple : 1"
                value={id}
                disabled={loading}
                onChange={e => {
                  setId(e.target.value)
                  setResult(null)
                }}
              />
            </>

          )}

          {mode === 'pdf' && (

            <div className="verify-upload">

              <h3>Importer votre diplôme</h3>

              <p>Format accepté : PDF</p>

              <input
                type="file"
                accept=".pdf,application/pdf"
                aria-label="Importer un diplôme PDF"
                disabled={loading}
                onChange={e =>
                  void handleFile(e.target.files?.[0])
                }
              />

              {fileName && <p>{fileName}</p>}

            </div>

          )}

          {mode === 'manual' && (

            <>
              <label htmlFor="diploma-hash">
                Hash SHA-256
              </label>

              <input
                id="diploma-hash"
                type="text"
                placeholder="0x..."
                value={hash}
                disabled={loading}
                onChange={e => {
                  setHash(e.target.value.trim())
                  setResult(null)
                }}
              />
            </>

          )}

          {mode === 'qr' && (
            <QRScanner onScan={handleScan} />
          )}

          {mode === 'pdf' && hash && (

            <div className="verify-hash">
              <strong>Empreinte SHA-256</strong>
              <code>{hash}</code>
            </div>

          )}

          {mode !== 'qr' && (

            <button
              className="verify-submit"
              disabled={loading || !hash}
              onClick={() => void verify(id, hash, chainId)}
            >
              {loading
                ? 'Vérification en cours...'
                : 'Vérifier le diplôme'}
            </button>

          )}

          {error && (

            <div className="alert alert-danger" role="alert">
              {error}
            </div>

          )}

        </div>

      </div>

      {result && (

        <div
          className={`verification-result result-${result.status}`}
          role="status"
        >

          <h2>
            {result.status === 'valid' && '✓ Diplôme valide'}
            {result.status === 'invalid' && '✕ Diplôme invalide'}
            {result.status === 'revoked' && '⚠ Diplôme révoqué'}
          </h2>

          <p>{result.message}</p>

          {result.issuer && (
            <p>Émetteur : {result.issuer}</p>
          )}

          {result.issuedAt !== undefined && (
            <p>
              Date d'émission : {formatDate(result.issuedAt)}
            </p>
          )}

          {result.reason && (
            <p>Motif de révocation : {result.reason}</p>
          )}

          {result.revokedAt !== undefined && (
            <p>
              Date de révocation : {formatDate(result.revokedAt)}
            </p>
          )}

        </div>

      )}

      <p className="verify-privacy">
        Votre document reste sur votre appareil.
        Seule son empreinte SHA-256 est utilisée
        pour la vérification.
      </p>

    </section>
  )
}
