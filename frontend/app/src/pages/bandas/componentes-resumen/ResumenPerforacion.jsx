import NoConfigurado from './NoConfigurado'

export default function ResumenPerforacion({ perforacion, configuracion }) {
  if (!perforacion?.agujeros_por_fila) return <NoConfigurado />

  return (
    <ul className="resumen-lista">
      <li>Agujeros por fila: {perforacion.agujeros_por_fila}</li>
      <li>Filas: {perforacion.filas}</li>
      <li>Diámetro: {perforacion.diametro} mm</li>
      <li style={{ marginBottom: '10px' }}>Paso entre filas: {perforacion.paso} mm</li>
      <li>Precio: {perforacion.precio_final} €</li>
      {configuracion?.comentarios && <li>Comentarios: {configuracion.comentarios}</li>}
    </ul>
  )
}
