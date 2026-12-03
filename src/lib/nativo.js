import { Capacitor } from '@capacitor/core'
import { Filesystem, Directory } from '@capacitor/filesystem'
import { Share } from '@capacitor/share'

export const esNativo = () => Capacitor.isNativePlatform()

/**
 * Convierte un Blob a base64 sin el prefijo data:...;base64,.
 */
export async function blobABase64(blob) {
  const buffer = await blob.arrayBuffer()
  const bytes = new Uint8Array(buffer)
  const tamanoBloque = 0x8000
  const partes = []

  for (let i = 0; i < bytes.length; i += tamanoBloque) {
    const bloque = bytes.subarray(i, i + tamanoBloque)
    partes.push(String.fromCharCode(...bloque))
  }

  return btoa(partes.join(''))
}

function esCancelacion(error) {
  const mensaje = String(error?.message ?? error ?? '').toLowerCase()
  return mensaje.includes('cancel') || error?.name === 'AbortError'
}

/**
 * Comparte un archivo usando plugins nativos en Capacitor o Web Share API en navegador.
 * Devuelve true si se compartió, false si el usuario canceló o si el navegador no soporta compartir archivos.
 */
export async function compartirArchivo({ blob, nombre, titulo, texto }) {
  if (esNativo()) {
    const data = await blobABase64(blob)
    const { uri } = await Filesystem.writeFile({
      path: nombre,
      data,
      directory: Directory.Cache
    })

    try {
      await Share.share({
        title: titulo,
        text: texto,
        files: [uri],
        dialogTitle: titulo
      })
      return true
    } catch (error) {
      if (esCancelacion(error)) {
        return false
      }
      throw error
    }
  }

  const opcionesArchivo = blob?.type ? { type: blob.type } : undefined
  const file = new File([blob], nombre, opcionesArchivo)

  if (typeof navigator !== 'undefined' && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({
        files: [file],
        title: titulo,
        text: texto
      })
      return true
    } catch (error) {
      if (esCancelacion(error)) {
        return false
      }
      throw error
    }
  }

  return false
}
