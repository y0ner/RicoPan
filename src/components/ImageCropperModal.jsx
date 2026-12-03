import React, { useState, useEffect } from 'react'
import { useRicoPan } from '../context/RicoPanContext'

export default function ImageCropperModal() {
  const {
    cropImageSource,
    setCropImageSource,
    setNewBreadPhoto,
    setEditBreadPhoto
  } = useRicoPan()

  const [imageElement, setImageElement] = useState(null)
  const [scale, setScale] = useState(1.0)
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 })
  const [baseDimensions, setBaseDimensions] = useState({ w: 0, h: 0, x0: 0, y0: 0 })

  // Touch zoom state
  const [pinching, setPinching] = useState(false)
  const [startPinchDist, setStartPinchDist] = useState(0)
  const [startPinchScale, setStartPinchScale] = useState(1.0)

  const viewportSize = 260 // Viewport width and height

  useEffect(() => {
    if (!cropImageSource?.src) {
      setImageElement(null)
      setBaseDimensions({ w: 0, h: 0, x0: 0, y0: 0 })
      setScale(1.0)
      setOffset({ x: 0, y: 0 })
      return
    }

    const img = new Image()
    img.onload = () => {
      const imgW = img.width
      const imgH = img.height
      const imgAspect = imgW / imgH

      let baseW = 0
      let baseH = 0
      if (imgAspect > 1) {
        // Landscape orientation
        baseW = viewportSize * imgAspect
        baseH = viewportSize
      } else {
        // Portrait or Square orientation
        baseW = viewportSize
        baseH = viewportSize / imgAspect
      }

      const x0 = (viewportSize - baseW) / 2
      const y0 = (viewportSize - baseH) / 2

      setBaseDimensions({ w: baseW, h: baseH, x0, y0 })
      setImageElement(img)
      setScale(1.0)
      setOffset({ x: 0, y: 0 })
    }
    img.src = cropImageSource.src
  }, [cropImageSource])

  if (!cropImageSource) return null

  // Helper to restrict translation offset so the image always covers the viewport
  const getClampedOffsets = (offsetX, offsetY, currentScale) => {
    const currentW = baseDimensions.w * currentScale
    const currentH = baseDimensions.h * currentScale
    
    const x0 = (viewportSize - currentW) / 2
    const y0 = (viewportSize - currentH) / 2
    
    const minX = x0
    const maxX = -x0
    const minY = y0
    const maxY = -y0
    
    const clampedX = Math.min(Math.max(offsetX, minX), maxX)
    const clampedY = Math.min(Math.max(offsetY, minY), maxY)
    
    return { x: clampedX, y: clampedY }
  }

  const handleScaleChange = (newScale) => {
    setScale(newScale)
    const clamped = getClampedOffsets(offset.x, offset.y, newScale)
    setOffset(clamped)
  }

  // --- MOUSE HANDLERS ---
  const handleMouseDown = (e) => {
    e.preventDefault()
    setDragging(true)
    setDragStart({
      x: e.clientX - offset.x,
      y: e.clientY - offset.y
    })
  }

  const handleMouseMove = (e) => {
    if (!dragging || pinching) return
    const newOffsetX = e.clientX - dragStart.x
    const newOffsetY = e.clientY - dragStart.y

    const clamped = getClampedOffsets(newOffsetX, newOffsetY, scale)
    setOffset(clamped)
  }

  const handleMouseUp = () => {
    setDragging(false)
  }

  // --- TOUCH HANDLERS (Pinch to Zoom & Pan) ---
  const handleTouchStart = (e) => {
    if (e.touches.length === 1) {
      // Single finger drag
      const touch = e.touches[0]
      setDragging(true)
      setPinching(false)
      setDragStart({
        x: touch.clientX - offset.x,
        y: touch.clientY - offset.y
      })
    } else if (e.touches.length === 2) {
      // Two finger pinch-to-zoom
      setPinching(true)
      setDragging(false)
      const t1 = e.touches[0]
      const t2 = e.touches[1]
      const dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY)
      setStartPinchDist(dist)
      setStartPinchScale(scale)
    }
  }

  const handleTouchMove = (e) => {
    if (pinching && e.touches.length === 2) {
      e.preventDefault() // Stop default browser gestures (bounce scrolling, zoom)
      const t1 = e.touches[0]
      const t2 = e.touches[1]
      const dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY)
      if (startPinchDist > 0) {
        const factor = dist / startPinchDist
        const newScale = Math.min(Math.max(startPinchScale * factor, 1.0), 3.0)
        setScale(newScale)
        
        // Clamp existing offset under new scale
        const clamped = getClampedOffsets(offset.x, offset.y, newScale)
        setOffset(clamped)
      }
    } else if (dragging && e.touches.length === 1) {
      e.preventDefault()
      const touch = e.touches[0]
      const newOffsetX = touch.clientX - dragStart.x
      const newOffsetY = touch.clientY - dragStart.y
      
      const clamped = getClampedOffsets(newOffsetX, newOffsetY, scale)
      setOffset(clamped)
    }
  }

  const handleTouchEnd = (e) => {
    setPinching(false)
    setDragging(false)
    
    // If one finger remains, smooth transition back to single-finger drag
    if (e.touches.length === 1) {
      const touch = e.touches[0]
      setDragging(true)
      setDragStart({
        x: touch.clientX - offset.x,
        y: touch.clientY - offset.y
      })
    }
  }

  const handleCrop = () => {
    if (!imageElement) return

    const canvas = document.createElement('canvas')
    const targetSize = 240 // Compress to 240x240 for sync and weight
    canvas.width = targetSize
    canvas.height = targetSize
    const ctx = canvas.getContext('2d')

    const ratio = targetSize / viewportSize

    const w = baseDimensions.w * scale
    const h = baseDimensions.h * scale
    const x = baseDimensions.x0 + offset.x
    const y = baseDimensions.y0 + offset.y

    ctx.drawImage(
      imageElement,
      x * ratio,
      y * ratio,
      w * ratio,
      h * ratio
    )

    const croppedBase64 = canvas.toDataURL('image/jpeg', 0.85)

    if (cropImageSource.isEdit) {
      setEditBreadPhoto(croppedBase64)
    } else {
      setNewBreadPhoto(croppedBase64)
    }

    setCropImageSource(null)
  }

  const handleCancel = () => {
    setCropImageSource(null)
  }

  const w = baseDimensions.w * scale
  const h = baseDimensions.h * scale
  const posX = baseDimensions.x0 + offset.x
  const posY = baseDimensions.y0 + offset.y

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 animate-fade-in">
      {/* Backdrop overlay */}
      <div
        className="absolute inset-0 bg-stone-900/50 backdrop-blur-xs"
        onClick={handleCancel}
      ></div>

      {/* Modal Container */}
      <div className="relative bg-white w-full max-w-sm rounded-[2rem] border border-stone-100 p-6 shadow-2xl animate-scale-up flex flex-col items-center space-y-4">
        {/* Title */}
        <div className="text-center">
          <h3 className="text-sm font-black text-stone-900">Acomodar Foto del Pan</h3>
          <p className="text-[11px] text-stone-500 font-semibold mt-1">
            Arrastra y pellizca (haz zoom) para centrar tu pan.
          </p>
        </div>

        {/* Viewport & Interactive Area */}
        <div
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseUp}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="w-[260px] h-[260px] relative overflow-hidden bg-stone-50 border border-stone-200 rounded-3xl select-none touch-none cursor-grab active:cursor-grabbing shadow-inner flex items-center justify-center"
        >
          {cropImageSource?.src && (
            <img
              src={cropImageSource.src}
              alt="Acomodar"
              className="absolute max-w-none pointer-events-none origin-top-left"
              style={{
                width: `${w}px`,
                height: `${h}px`,
                transform: `translate3d(${posX}px, ${posY}px, 0)`,
                top: 0,
                left: 0
              }}
            />
          )}

          {/* Facebook-style circular masking overlay */}
          <div className="absolute inset-0 rounded-full border border-white/60 pointer-events-none shadow-[0_0_0_9999px_rgba(28,25,23,0.45)]"></div>
          
          {/* Subtle dashed ring to clearly define the square vs circle visual */}
          <div className="absolute inset-0 rounded-full border-2 border-dashed border-orange-500/30 pointer-events-none"></div>
        </div>

        {/* Zoom Slider */}
        <div className="flex items-center gap-3 w-full px-2 text-stone-500 text-xs font-bold">
          <span>➖</span>
          <input
            type="range"
            min="1.00"
            max="3.00"
            step="0.01"
            value={scale}
            onChange={(e) => handleScaleChange(parseFloat(e.target.value))}
            className="flex-1 accent-orange-600 h-1.5 bg-stone-100 rounded-lg appearance-none cursor-pointer"
          />
          <span>➕</span>
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-2.5 w-full pt-1">
          <button
            type="button"
            onClick={handleCancel}
            className="py-3.5 rounded-2xl text-xs font-black bg-stone-100 hover:bg-stone-200 text-stone-700 transition-all cursor-pointer text-center"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleCrop}
            className="py-3.5 rounded-2xl text-xs font-black bg-orange-600 hover:bg-orange-700 text-white font-bold shadow-md transition-all cursor-pointer text-center"
          >
            Listo ✓
          </button>
        </div>
      </div>
    </div>
  )
}
