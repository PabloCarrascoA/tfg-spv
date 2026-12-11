import NoConfigurado from './NoConfigurado'

export default function ResumenPerfilTransversal({ perfil, configuracion }) {
  if (perfil?.codigo && !perfil.tresbolillo) {
    return (
      <ul className="resumen-lista">
        <li><strong>Perfil: </strong>{configuracion?.tipoPerfilT}</li>
        <li>Nº de filas: {perfil?.cantidad}</li>
        <li>Color del perfil: {configuracion?.color}</li>
        <li>{perfil?.perfiles_por_fila > 1 ? 'Ancho total del conjunto (perfiles + luz)' : 'Ancho del perfil'}: {perfil?.ancho} mm</li>
        {configuracion?.distancia && <li>Distancia paso: {configuracion.distancia} mm</li>}
        <li>Margen lateral: {perfil?.margen} mm</li>
        <li>Nº de perfiles por fila: {perfil?.perfiles_por_fila}</li>
        {perfil?.perfiles_por_fila > 1 && <>
          <li>{perfil?.perfiles_por_fila > 2 ? 'Ancho de los perfiles' : 'Ancho 1'}: {perfil?.ancho1} mm</li>
          {perfil?.perfiles_por_fila <= 2 && <li>Ancho 2: {perfil?.ancho2} mm</li>}
          <li>Luz interior: {perfil?.luz} mm</li>
        </>}
        <li><strong>Precio perfiles: </strong>{perfil?.precio_final} €</li>
        {configuracion?.comentarios && <li>Comentarios: {configuracion.comentarios}</li>}
      </ul>
    )
  }

  if (perfil?.tresbolillo && (perfil.hilera1 || perfil.hilera2)) {
    return (
      <ul className="resumen-lista">
        <li style={{ marginBottom: '10px', fontWeight: 'bold' }}>TRESBOLILLO</li>

        <li style={{ marginBottom: '10px' }}>Número de hileras: {perfil.hileras}</li>
        <li><span style={{ fontWeight: 'bold' }}>HILERA 1:</span></li>
        <li>Perfil: {configuracion?.tipoPerfilTH1}</li>
        <li>Color del perfil: {configuracion?.colorH1}</li>
        <li>Ancho del perfil: {perfil?.hilera1?.ancho} mm</li>
        <li>Número de perfiles: {perfil?.hilera1?.cantidad}</li>
        <li>Paso entre perfiles: {perfil?.hilera1?.paso} mm</li>
        <li>Margen lateral izquierdo: {perfil?.hilera1?.margen_izquierdo} mm</li>
        <li style={{ marginBottom: '10px' }}>Margen lateral derecho: {perfil?.hilera1?.margen_derecho} mm</li>
        {perfil.hileras > 1 && <>
          <li><span style={{ fontWeight: 'bold' }}>HILERA 2:</span></li>
          <li>Perfil: {configuracion?.tipoPerfilTH2}</li>
          <li>Color del perfil: {configuracion?.colorH2}</li>
          <li>Ancho del perfil: {perfil?.hilera2?.ancho} mm</li>
          <li>Número de perfiles: {perfil?.hilera2?.cantidad}</li>
          <li>Paso entre perfiles: {perfil?.hilera2?.paso} mm</li>
          <li>Margen lateral izquierdo: {perfil?.hilera2?.margen_izquierdo} mm</li>
          <li style={{ marginBottom: '10px' }}>Margen lateral derecho: {perfil?.hilera2?.margen_derecho} mm</li>
        </>}
        <li>Precio perfiles: {perfil?.precio_tresbolillo_final} €</li>
        {configuracion?.comentarios && <li>Comentarios: {configuracion.comentarios}</li>}
      </ul>
    )
  }

  return <NoConfigurado />
}
