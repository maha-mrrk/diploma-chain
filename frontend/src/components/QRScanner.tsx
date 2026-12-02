
import { useEffect, useRef } from 'react'
import { Html5QrcodeScanner } from 'html5-qrcode'

interface Props {
  onScan: (value: string) => void
}

export default function QRScanner({ onScan }: Props) {

  const callback = useRef(onScan)

  useEffect(() => {
    callback.current = onScan
  }, [onScan])

  useEffect(() => {

    let scanned = false

    const scanner = new Html5QrcodeScanner(
      'qr-reader',
      {
        fps: 10,
        qrbox: { width: 220, height: 220 }
      },
      false
    )

    scanner.render(
      (decodedText) => {
        if (scanned) return
        scanned = true
        callback.current(decodedText)
      },
      () => {}
    )

    return () => {
      void scanner.clear().catch(() => {})
    }

  }, [])

  return <div id="qr-reader" />
}
