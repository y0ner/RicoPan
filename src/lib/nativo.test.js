// @vitest-environment node
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'

const {
  isNativePlatformMock,
  writeFileMock,
  shareMock
} = vi.hoisted(() => ({
  isNativePlatformMock: vi.fn(),
  writeFileMock: vi.fn(),
  shareMock: vi.fn()
}))

vi.mock('@capacitor/core', () => ({
  Capacitor: {
    isNativePlatform: isNativePlatformMock
  }
}))

vi.mock('@capacitor/filesystem', () => ({
  Filesystem: {
    writeFile: writeFileMock
  },
  Directory: {
    Cache: 'CACHE'
  }
}))

vi.mock('@capacitor/share', () => ({
  Share: {
    share: shareMock
  }
}))

import { esNativo, blobABase64, compartirArchivo } from './nativo'

describe('nativo', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    isNativePlatformMock.mockReturnValue(false)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('esNativo refleja Capacitor.isNativePlatform()', () => {
    isNativePlatformMock.mockReturnValueOnce(true).mockReturnValueOnce(false)

    expect(esNativo()).toBe(true)
    expect(esNativo()).toBe(false)
  })

  it('blobABase64 convierte un Blob conocido a base64 sin prefijo data URI', async () => {
    const blob = new Blob(['RicoPan PDF'], { type: 'application/pdf' })

    const base64 = await blobABase64(blob)

    expect(base64).toBe(Buffer.from('RicoPan PDF').toString('base64'))
    expect(base64.startsWith('data:')).toBe(false)
  })

  it('blobABase64 convierte correctamente bytes binarios arbitrarios', async () => {
    const bytes = new Uint8Array([0, 127, 128, 255, 10, 13])
    const blob = new Blob([bytes], { type: 'application/octet-stream' })

    const base64 = await blobABase64(blob)

    expect(base64).toBe(Buffer.from(bytes).toString('base64'))
  })

  it('compartirArchivo en nativo escribe en Directory.Cache y comparte la uri devuelta', async () => {
    isNativePlatformMock.mockReturnValue(true)
    writeFileMock.mockResolvedValue({ uri: 'file:///data/user/0/com.y0ner.ricopan/cache/reporte.pdf' })
    shareMock.mockResolvedValue({ activityType: 'com.whatsapp' })

    const blob = new Blob(['contenido-pdf'], { type: 'application/pdf' })
    const resultado = await compartirArchivo({
      blob,
      nombre: 'reporte.pdf',
      titulo: 'Reporte RicoPan',
      texto: 'Producción del día'
    })

    expect(resultado).toBe(true)
    expect(writeFileMock).toHaveBeenCalledWith({
      path: 'reporte.pdf',
      data: Buffer.from('contenido-pdf').toString('base64'),
      directory: 'CACHE'
    })
    expect(shareMock).toHaveBeenCalledWith({
      title: 'Reporte RicoPan',
      text: 'Producción del día',
      files: ['file:///data/user/0/com.y0ner.ricopan/cache/reporte.pdf'],
      dialogTitle: 'Reporte RicoPan'
    })
  })

  it('compartirArchivo en nativo devuelve false si el usuario cancela el diálogo', async () => {
    isNativePlatformMock.mockReturnValue(true)
    writeFileMock.mockResolvedValue({ uri: 'file:///cache/reporte.pdf' })
    shareMock.mockRejectedValue(new Error('Share canceled'))

    const resultado = await compartirArchivo({
      blob: new Blob(['pdf'], { type: 'application/pdf' }),
      nombre: 'reporte.pdf',
      titulo: 'Reporte RicoPan',
      texto: 'Producción del día'
    })

    expect(resultado).toBe(false)
  })

  it('compartirArchivo en nativo propaga el error si falla la escritura', async () => {
    isNativePlatformMock.mockReturnValue(true)
    writeFileMock.mockRejectedValue(new Error('Sin espacio en caché'))

    await expect(
      compartirArchivo({
        blob: new Blob(['pdf'], { type: 'application/pdf' }),
        nombre: 'reporte.pdf',
        titulo: 'Reporte RicoPan',
        texto: 'Producción del día'
      })
    ).rejects.toThrow('Sin espacio en caché')

    expect(shareMock).not.toHaveBeenCalled()
  })

  it('compartirArchivo en nativo propaga errores reales al compartir', async () => {
    isNativePlatformMock.mockReturnValue(true)
    writeFileMock.mockResolvedValue({ uri: 'file:///cache/reporte.pdf' })
    shareMock.mockRejectedValue(new Error('Fallo interno del sistema'))

    await expect(
      compartirArchivo({
        blob: new Blob(['pdf'], { type: 'application/pdf' }),
        nombre: 'reporte.pdf',
        titulo: 'Reporte RicoPan',
        texto: 'Producción del día'
      })
    ).rejects.toThrow('Fallo interno del sistema')
  })

  it('compartirArchivo en web sin navigator.canShare devuelve false sin llamar a los plugins', async () => {
    isNativePlatformMock.mockReturnValue(false)
    vi.stubGlobal('navigator', {})

    const resultado = await compartirArchivo({
      blob: new Blob(['pdf'], { type: 'application/pdf' }),
      nombre: 'reporte.pdf',
      titulo: 'Reporte RicoPan',
      texto: 'Producción del día'
    })

    expect(resultado).toBe(false)
    expect(writeFileMock).not.toHaveBeenCalled()
    expect(shareMock).not.toHaveBeenCalled()
  })

  it('compartirArchivo en web con navigator.canShare comparte el File y devuelve true', async () => {
    isNativePlatformMock.mockReturnValue(false)
    const canShare = vi.fn().mockReturnValue(true)
    const share = vi.fn().mockResolvedValue(undefined)
    vi.stubGlobal('navigator', { canShare, share })

    const resultado = await compartirArchivo({
      blob: new Blob(['pdf'], { type: 'application/pdf' }),
      nombre: 'reporte.pdf',
      titulo: 'Reporte RicoPan',
      texto: 'Producción del día'
    })

    expect(resultado).toBe(true)
    expect(canShare).toHaveBeenCalledTimes(1)
    expect(share).toHaveBeenCalledTimes(1)
    const argShare = share.mock.calls[0][0]
    expect(argShare.title).toBe('Reporte RicoPan')
    expect(argShare.text).toBe('Producción del día')
    expect(argShare.files).toHaveLength(1)
    expect(argShare.files[0].name).toBe('reporte.pdf')
    expect(argShare.files[0].type).toBe('application/pdf')
    expect(writeFileMock).not.toHaveBeenCalled()
    expect(shareMock).not.toHaveBeenCalled()
  })

  it('compartirArchivo en web devuelve false si el usuario cancela con AbortError', async () => {
    isNativePlatformMock.mockReturnValue(false)
    const abortError = new Error('The user aborted a request.')
    abortError.name = 'AbortError'
    vi.stubGlobal('navigator', {
      canShare: vi.fn().mockReturnValue(true),
      share: vi.fn().mockRejectedValue(abortError)
    })

    const resultado = await compartirArchivo({
      blob: new Blob(['pdf'], { type: 'application/pdf' }),
      nombre: 'reporte.pdf',
      titulo: 'Reporte RicoPan',
      texto: 'Producción del día'
    })

    expect(resultado).toBe(false)
  })
})
