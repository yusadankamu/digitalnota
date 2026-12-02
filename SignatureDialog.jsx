import { useEffect, useRef, useState } from 'react'

const W = 960
const H = 360

// Papan tanda tangan: goresan hitam di atas kanvas transparan, lalu dipangkas ke ukuran goresan.
export default function SignatureDialog({ onSave, onClose }) {
  const dlg = useRef(null)
  const cv = useRef(null)
  const drawing = useRef(false)
  const last = useRef(null)
  const [empty, setEmpty] = useState(true)

  useEffect(() => {
    dlg.current.showModal()
  }, [])

  const ctx = () => {
    const c = cv.current.getContext('2d')
    c.strokeStyle = '#000'
    c.fillStyle = '#000'
    c.lineWidth = 5
    c.lineCap = 'round'
    c.lineJoin = 'round'
    return c
  }
  const point = (e) => {
    const r = cv.current.getBoundingClientRect()
    return { x: ((e.clientX - r.left) * W) / r.width, y: ((e.clientY - r.top) * H) / r.height }
  }

  function down(e) {
    cv.current.setPointerCapture(e.pointerId)
    drawing.current = true
    const p = point(e)
    last.current = p
    const c = ctx()
    c.beginPath()
    c.arc(p.x, p.y, 2.5, 0, Math.PI * 2)
    c.fill()
    setEmpty(false)
  }
  function move(e) {
    if (!drawing.current) return
    const p = point(e)
    const c = ctx()
    c.beginPath()
    c.moveTo(last.current.x, last.current.y)
    c.lineTo(p.x, p.y)
    c.stroke()
    last.current = p
  }
  const up = () => {
    drawing.current = false
  }
  function clear() {
    cv.current.getContext('2d').clearRect(0, 0, W, H)
    setEmpty(true)
  }

  function save() {
    const c = cv.current
    const { data } = c.getContext('2d').getImageData(0, 0, W, H)
    let x0 = W, y0 = H, x1 = -1, y1 = -1
    for (let y = 0; y < H; y++) {
      for (let x = 0; x < W; x++) {
        if (data[(y * W + x) * 4 + 3] > 0) {
          if (x < x0) x0 = x
          if (x > x1) x1 = x
          if (y < y0) y0 = y
          if (y > y1) y1 = y
        }
      }
    }
    if (x1 < 0) return
    const pad = 8
    x0 = Math.max(0, x0 - pad)
    y0 = Math.max(0, y0 - pad)
    x1 = Math.min(W - 1, x1 + pad)
    y1 = Math.min(H - 1, y1 + pad)
    const out = document.createElement('canvas')
    out.width = x1 - x0 + 1
    out.height = y1 - y0 + 1
    out.getContext('2d').drawImage(c, x0, y0, out.width, out.height, 0, 0, out.width, out.height)
    onSave(out.toDataURL('image/png'))
    dlg.current.close()
  }

  return (
    <dialog ref={dlg} className="dlg wide" onClose={onClose} aria-labelledby="sig-title">
      <h2 id="sig-title">Tanda tangan</h2>
      <p>Goreskan tanda tangan di kotak dengan mouse, jari, atau pena layar.</p>
      <canvas
        ref={cv}
        className="sig-canvas"
        width={W}
        height={H}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
        aria-label="Area menggambar tanda tangan"
      />
      <div className="dlg-actions">
        <button className="btn dark" onClick={clear} disabled={empty}>Hapus</button>
        <button className="btn dark" onClick={() => dlg.current.close()}>Batal</button>
        <button className="btn fill" onClick={save} disabled={empty}>Pakai tanda tangan</button>
      </div>
    </dialog>
  )
}
