import NoConfigurado from './NoConfigurado'

const ACOTADOS = [
  { value: 1, label: 'Canto banda / Canto perfil' },
  { value: 2, label: 'Canto banda / Centro perfil' },
  { value: 3, label: 'Entre centros de perfiles' },
  { value: 4, label: 'Interior / Interior' },
  { value: 5, label: 'Según plano' },
  { value: 6, label: 'Perfiles a los extremos' },
]

const CAMPO_POR_ACOTADO = {
  1: 'distanciaBordeBanda',
  2: 'distanciaBordeCentro',
  3: 'distancia',
  4: 'distanciaEntreBandas',
}

function getLabelAcotado(acotado) {
  return ACOTADOS.find(a => a.value === acotado)?.label ?? 'Canto banda / Centro perfil'
}

function getValorAcotado(perfilState, acotado) {
  const campo = CAMPO_POR_ACOTADO[acotado]
  return campo ? perfilState?.[campo] : null
}

export default function ResumenPerfilLongitudinal({ perfil, configuracion }) {
  if (!(perfil?.superior?.codigo || perfil?.inferior?.codigo)) return <NoConfigurado />

  return (
    <ul className="resumen-lista">
      {perfil?.superior?.codigo && <>
        <li style={{ fontWeight: 'bold' }}>Perfil superior: {configuracion?.superior?.tipo ?? 'No hay tipo disponible'}</li>
        <li>Nº perfiles sup.: {perfil?.superior?.cantidad}</li>
        <li>Distancia {getLabelAcotado(configuracion?.acotacionSuperior)} sup.: {getValorAcotado(configuracion?.superior, configuracion?.acotacionSuperior) ?? perfil?.superior?.distancia_margen} {configuracion?.inferior?.acotado !== 6 && "mm"}
        </li>
        <li>Precio perfil superior: {perfil?.superior?.precio_final} €</li>
        <li style={{ marginBottom: '10px' }}>Color del perfil: {configuracion?.colorPerfilSuperior}</li>
      </>}

      {perfil?.inferior?.codigo && <>
        <li style={{ fontWeight: 'bold' }}>Perfil inferior: {configuracion?.inferior?.tipo ?? 'No hay tipo disponible'}</li>
        <li>Nº perfiles inf.: {perfil?.inferior?.cantidad}</li>
        <li>
          {configuracion?.inferior?.acotado !== 6 && <>Distancia </>}
          {getLabelAcotado(configuracion?.acotacionInferior)} inf.:
          {getValorAcotado(configuracion?.inferior, configuracion?.acotacionInferior) ?? perfil?.inferior?.distancia_margen}{" "}
          {configuracion?.inferior?.acotado !== 6 && " mm"}
        </li>
        <li>Precio perfil inferior: {perfil?.inferior?.precio_final} €</li>
        <li style={{ marginBottom: '10px' }}>Color del perfil: {configuracion?.colorPerfilInferior}</li>
      </>}
      {perfil?.superior?.codigo && perfil?.inferior?.codigo && <li> <span style={{ fontWeight: 'bold '}}>Precio total perfiles:</span> {perfil?.precio_final} €</li>}
      {configuracion?.comentarios && <li>Comentarios: {configuracion.comentarios}</li>}
    </ul>
  )
}
