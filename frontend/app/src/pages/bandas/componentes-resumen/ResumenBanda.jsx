import NoConfigurado from './NoConfigurado'

export default function ResumenBanda({ banda, configuracion }) {
  if (!banda?.articulo?.codigo_barras) return <NoConfigurado />

  return (
    <ul className="resumen-lista">
      <li><strong>Banda: </strong>{banda.articulo.codigo_barras} - {banda.articulo.descripcion}</li>
      <li>Cantidad: {banda.cantidad}</li>
      <li>Largo: {banda.largo} mm</li>
      <li>Ancho: {configuracion?.ancho} mm</li>
      <li style={{ marginBottom: '10px' }}><strong>Precio banda: </strong>{banda.precio} €</li>

      <li><strong>Empalme: </strong>{banda.tipo_empalme} — {banda.subtipo_empalme ?? 'Banda abierta'}</li>
      <li><strong>Precio empalme: </strong>{banda.precio_empalme} €</li>
      {configuracion?.comentarios && <li>Comentarios: {configuracion.comentarios}</li>}
    </ul>
  )
}
