
import { useEffect, useState, useCallback } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import type { EventLog } from 'ethers'
import { useWallet } from '../context/useWallet'
import { getContract, toWalletError } from '../lib/contract'
import { getDeploymentBlock } from '../lib/config'
import { STATUS_LABELS, STATUS } from '../lib/enums'
import { hashFile } from '../lib/hash'

interface Diploma {
  id: string
  hash: string
  issuer: string
  issuedAt: number
  status: number
  metadataURI: string
  reason: string
}

export default function Student() {
  const { session, connect, connecting } = useWallet()

  const [diplomas, setDiplomas] = useState<Diploma[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [selected, setSelected] = useState<Diploma | null>(null)


  const loadDiplomas = useCallback(async () => {
    if (!session) return
  
    setLoading(true)
    setError('')
    setDiplomas([])
    setSelected(null)
  
    try {
      const contract = getContract(
        session.provider,
        session.chainId
      )
  
      const events = await contract.queryFilter(
        contract.filters.Issued(null, session.address, null),
        getDeploymentBlock(session.chainId)
      )
  
      const list: Diploma[] = []
  
      for (const event of events) {
        const id = (event as EventLog).args.diplomaId
        const diploma = await contract.diplomas(id)
  
        list.push({
          id: id.toString(),
          hash: diploma.hash,
          issuer: diploma.issuer,
          issuedAt: Number(diploma.issuedAt),
          status: Number(diploma.status),
          metadataURI: diploma.metadataURI,
          reason: diploma.revocationReason
        })
      }
  
      setDiplomas(list.reverse())
  
    } catch (err) {
      setError(toWalletError(err).message)
    } finally {
      setLoading(false)
    }
  }, [session])
  

  useEffect(() => {
    void loadDiplomas()
  }, [loadDiplomas])

  function verificationUrl(diploma: Diploma) {
    return `${window.location.origin}/verify?id=${diploma.id}&hash=${diploma.hash}&chainId=${session?.chainId}`
  }

  
  async function downloadPDF(diploma: Diploma) {
    setError('')

    try {
      const metadataUrl = new URL(diploma.metadataURI)

      if (!['http:', 'https:'].includes(metadataUrl.protocol)) {
        throw new Error('Adresse du document invalide.')
      }

      const response = await fetch(
        `${metadataUrl.href.replace(/\/$/, '')}/pdf`
      )

      if (!response.ok) {
        throw new Error('Le fichier PDF est introuvable.')
      }

      const blob = await response.blob()
      const hash = await hashFile(blob)

      if (hash.toLowerCase() !== diploma.hash.toLowerCase()) {
        throw new Error('Le document téléchargé a été modifié.')
      }

      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')

      link.href = url
      link.download = `diplome-${diploma.id}.pdf`

      document.body.appendChild(link)
      link.click()
      link.remove()

      setTimeout(() => URL.revokeObjectURL(url), 1000)

    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Erreur de téléchargement.'
      )
    }
  }


  function downloadQR() {
    const svg = document.getElementById('diploma-qr')

    if (!svg || !selected) return

    const content = new XMLSerializer().serializeToString(svg)

    const blob = new Blob([content], {
      type: 'image/svg+xml;charset=utf-8'
    })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')

    link.href = url
    link.download = `diploma-${selected.id}-qr.svg`
    link.click()

    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  if (!session) {
    return (
      <section className="student-page">
        <h1>Espace étudiant</h1>

        <p>
          Connectez votre portefeuille pour accéder
          à vos diplômes certifiés.
        </p>

        <button onClick={() => void connect()} disabled={connecting}>
          {connecting ? 'Connexion...' : 'Connecter MetaMask'}
        </button>
      </section>
    )
  }

  return (
    <section className="student-page">
      <div className="student-header">
        <div>
          <h1>Mes diplômes</h1>
          <p>Consultez et partagez vos diplômes certifiés.</p>
        </div>

        <button onClick={() => void loadDiplomas()} disabled={loading}>
          Actualiser
        </button>
      </div>

      <div className="student-stats">
        <div className="student-stat">
          <span>Total des diplômes</span>
          <h2>{diplomas.length}</h2>
        </div>

        <div className="student-stat">
          <span>Diplômes valides</span>
          <h2>
            {diplomas.filter(d => d.status === STATUS.Valid).length}
          </h2>
        </div>

        <div className="student-stat">
          <span>Diplômes révoqués</span>
          <h2>
            {diplomas.filter(d => d.status === STATUS.Revoked).length}
          </h2>
        </div>
      </div>

      {loading && <p>Chargement des diplômes...</p>}

      {error && (
        <p className="alert alert-danger">{error}</p>
      )}

      {!loading && !error && diplomas.length === 0 && (
        <p>Aucun diplôme associé à votre portefeuille.</p>
      )}

      <div className="diploma-grid">
        {diplomas.map(diploma => (
          <article className="diploma-card" key={diploma.id}>

            <span className={`badge ${
              diploma.status === STATUS.Valid
                ? 'badge-valid'
                : 'badge-revoked'
            }`}>
              {STATUS_LABELS[diploma.status]}
            </span>

            <h2>Diplôme #{diploma.id}</h2>

            <p>
              Date d'émission :{' '}
              {new Date(
                diploma.issuedAt * 1000
              ).toLocaleDateString('fr-FR')}
            </p>

            <p>
              Émetteur : {diploma.issuer.slice(0, 10)}...
            </p>

            <p title={diploma.hash}>
              Hash : {diploma.hash.slice(0, 18)}...
            </p>

            {diploma.status === STATUS.Revoked && (
              <p>Motif : {diploma.reason}</p>
            )}

            <div className="diploma-actions">

              <button onClick={() => setSelected(diploma)}>
                Générer QR Code
              </button>

              <button onClick={() => void downloadPDF(diploma)}>
                Télécharger PDF
              </button>

              <a
                href={verificationUrl(diploma)}
                target="_blank"
                rel="noreferrer"
              >
                Vérifier
              </a>

              {/^https?:\/\//i.test(diploma.metadataURI) && (
                <a
                  href={diploma.metadataURI}
                  target="_blank"
                  rel="noreferrer"
                >
                  Métadonnées
                </a>
              )}

            </div>
          </article>
        ))}
      </div>

      {selected && (
        <div className="qr-overlay">
          <div className="qr-modal">

            <h2>Diplôme #{selected.id}</h2>
            <p>Scannez ce QR code pour vérifier le diplôme.</p>

            <QRCodeSVG
              id="diploma-qr"
              value={verificationUrl(selected)}
              size={220}
              marginSize={2}
            />

            <button onClick={downloadQR}>
              Télécharger le QR Code
            </button>

            <button
              className="secondary"
              onClick={() => setSelected(null)}
            >
              Fermer
            </button>

          </div>
        </div>
      )}
    </section>
  )
}
