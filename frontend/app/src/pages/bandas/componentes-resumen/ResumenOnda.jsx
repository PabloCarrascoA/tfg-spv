import NoConfigurado from './NoConfigurado'

const formatoMedidaOnda = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 })

export default function ResumenOnda({ onda }) {
  if (!onda) return <NoConfigurado />

  const continuidad = onda.continua == null ? '' : onda.continua ? ' continuas' : ' discontinuas'
  const identificacion = [onda.codigoOnda, onda.tipo?.trim()].filter(Boolean).join(' - ')
  const medidas = [
    ['Base', onda.base],
    ['Altura', onda.altura],
    ['Ancho de la onda', onda.anchoOnda],
    ['Interrupción central', onda.columnas > 1 ? onda.luz : null],
    ['Margen lateral', onda.margen],
    ['Paso', onda.paso],
    ['Pisada', onda.pisada],
  ]

  return (
    <ul className="resumen-lista">
      <li><strong>Onda: </strong>{identificacion}</li>
      <li>Nº de filas: {onda.cantidad}</li>
      <li>Nº de ondas{continuidad} por fila: {onda.columnas}</li>
      {medidas.filter(([, valor]) => valor != null).map(([etiqueta, valor]) => (
        <li key={etiqueta}>{etiqueta}: {formatoMedidaOnda.format(valor)} mm</li>
      ))}
      <li><strong>Precio onda: </strong>{onda.precio_final} €</li>
      {onda.comentarios && <li>Comentarios: {onda.comentarios}</li>}
    </ul>
  )
}
