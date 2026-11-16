export function obtenerMaterialBanda(tipo) {
  const detalle = Array.isArray(tipo) ? tipo[0] : tipo
  const codigo = Number(detalle?.cod ?? detalle)

  if (codigo === 0) return null
  if (codigo === 1) return 'PVC'
  if (codigo === 2) return 'PU'

  const material = String(detalle?.value ?? '').trim().toUpperCase()
  return ['PVC', 'PU'].includes(material) ? material : null
}
