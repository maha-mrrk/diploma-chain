
import { describe, it, expect, vi } from 'vitest'
import {
  render,
  screen,
  fireEvent,
  cleanup
} from '@testing-library/react'
import { afterEach } from 'vitest'
import { MemoryRouter } from 'react-router-dom'
import Verify from '../pages/Verify'

vi.mock('../lib/verifyDiploma', () => ({
  verifyDiploma: vi.fn()
}))

import { verifyDiploma } from '../lib/verifyDiploma'

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

const hash = '0x' + 'a'.repeat(64)

function renderPage() {
  render(
    <MemoryRouter>
      <Verify />
    </MemoryRouter>
  )
}

function fillForm() {
  fireEvent.click(
    screen.getByText('Saisie manuelle')
  )

  fireEvent.change(
    screen.getByLabelText(/Identifiant du diplôme/i),
    { target: { value: '1' } }
  )

  fireEvent.change(
    screen.getByLabelText('Hash SHA-256'),
    { target: { value: hash } }
  )

  fireEvent.click(
    screen.getByRole('button', {
      name: 'Vérifier le diplôme'
    })
  )
}

describe('Vérification publique', () => {

  it('affiche la page de vérification', () => {
    renderPage()

    expect(
      screen.getByRole('heading', {
        name: 'Vérifier un diplôme'
      })
    ).toBeTruthy()
  })

  it('affiche un diplôme valide', async () => {

    vi.mocked(verifyDiploma).mockResolvedValue({
      status: 'valid',
      message: 'Diplôme authentique.'
    })

    renderPage()
    fillForm()

    expect(
      await screen.findByText('✓ Diplôme valide')
    ).toBeTruthy()
  })

  it('affiche un diplôme invalide', async () => {

    vi.mocked(verifyDiploma).mockResolvedValue({
      status: 'invalid',
      message: 'Hash incorrect.'
    })

    renderPage()
    fillForm()

    expect(
      await screen.findByText('✕ Diplôme invalide')
    ).toBeTruthy()
  })

  it('affiche un diplôme révoqué', async () => {

    vi.mocked(verifyDiploma).mockResolvedValue({
      status: 'revoked',
      message: 'Diplôme révoqué.',
      reason: 'Fraude'
    })

    renderPage()
    fillForm()

    expect(
      await screen.findByText('⚠ Diplôme révoqué')
    ).toBeTruthy()

    expect(
      screen.getByText('Motif de révocation : Fraude')
    ).toBeTruthy()
  })

  it('gère une erreur RPC', async () => {

    vi.mocked(verifyDiploma).mockRejectedValue(
      new Error('RPC indisponible')
    )

    renderPage()
    fillForm()

    expect(
      await screen.findByText('RPC indisponible')
    ).toBeTruthy()
  })
})
