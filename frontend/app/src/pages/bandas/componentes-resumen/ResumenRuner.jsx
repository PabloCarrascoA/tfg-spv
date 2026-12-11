import NoConfigurado from './NoConfigurado'

export default function ResumenRuner({ runer, configuracion }) {
  if (!runer?.codigo) return <NoConfigurado />

  return (
    <ul className="resumen-lista">
      <li><strong>Runer: </strong>{runer.codigo}</li>
      <li>Color del runer: {configuracion?.color}</li>
      <li>Nº runers: {runer.cantidad}</li>
      <li>Luz: {runer.luz} mm</li>
      <li>Margen: {runer.margen} mm</li>
      <li><strong>Precio runer: </strong>{runer.precio_final} €</li>
      {configuracion?.comentarios && <li>Comentarios: {configuracion.comentarios}</li>}
    </ul>
  )
}
