export function construirPayload(state) {
  const toFloat = val => parseFloat(val) || null
  const toFloatOnda = val => {
    const numero = parseFloat(val)
    return Number.isFinite(numero) ? numero : null
  }

  const perfilL = state.perfilL ? {
    superior: sanearPerfilLongitudinal(state.perfilL.superior),
    inferior: sanearPerfilLongitudinal(state.perfilL.inferior),
    comentarios: state.perfilL.comentarios ?? null,
  } : null

  const perfilT = sanearPerfilT(state.perfilT)

  const runer = state.runer?.codigoRuner ? {
    codigoRuner: state.runer.codigoRuner,
    cantidad: Number(state.runer.cantidad),
    margen: toFloat(state.runer.margen),
    luz: toFloat(state.runer.luz),
    anchoRuner: toFloat(state.runer.anchoRuner),
    comentarios: state.runer.comentarios ?? null,
    color: state.runer.color ?? null,
    tipo: state.runer.tipo ?? null,
  } : null

  const perforacion = state.perforaciones ? {
    agujerosPorFila: toFloat(state.perforaciones.agujerosPorFila),
    filas: toFloat(state.perforaciones.filas),
    diametro: toFloat(state.perforaciones.diametro) ?? 10,
  } : null

  const onda = state.onda?.codigoOnda ? {
    codigoOnda: state.onda.codigoOnda,
    cantidad: Number(state.onda.cantidad),
    columnas: Number(state.onda.columnas ?? 1),
    continua: state.onda.continua ?? null,
    base: toFloatOnda(state.onda.base),
    altura: toFloatOnda(state.onda.altura),
    anchoOndaTotal: toFloatOnda(state.onda.anchoOndaTotal ?? state.onda.anchoOnda),
    anchoOnda: toFloatOnda(state.onda.anchoOnda),
    pisada: toFloatOnda(state.onda.pisada),
    margen: toFloatOnda(state.onda.margen),
    luz: toFloatOnda(state.onda.luz),
    paso: toFloatOnda(state.onda.paso),
    comentarios: state.onda.comentarios ?? null,
  } : null

  return {
    cliente: state.cliente ?? null,
    banda: state.banda?.banda ?? null,
    cantidad_bandas: state.banda?.cantidad ?? 1,
    largo_banda: toFloat(state.banda?.longitud),
    ancho_banda: toFloat(state.banda?.anchoAjustado),
    tipo_empalme: state.banda?.tipoEmpalme ?? null,
    subtipo_empalme: state.banda?.subtipoEmpalme ?? null,
    perfilL,
    perfilT,
    runer,
    perforacion,
    onda,
  }
}

function sanearPerfilT(perfilT) {
  if (!perfilT) return null

  const limpio = {}

  for (const [clave, valor] of Object.entries(perfilT)) {
    if (valor === '') {
      limpio[clave] = null
    } else {
      limpio[clave] = valor
    }
  }

  return limpio
}

function sanearPerfilLongitudinal(perfil) {
  if (!perfil) return null
  const toFloat = valor => {
    const numero = parseFloat(valor)
    return Number.isFinite(numero) ? numero : null
  }
  return {
    activo: Boolean(perfil.activo),
    codigo: perfil.codigo || null,
    cantidad: toFloat(perfil.cantidad),
    distanciaBordeCentro: toFloat(perfil.distanciaBordeCentro),
    distanciaBordeBanda: toFloat(perfil.distanciaBordeBanda),
    distanciaEntreBandas: toFloat(perfil.distanciaEntreBandas),
    distancia: toFloat(perfil.distancia),
    acotado: toFloat(perfil.acotado),
    centrado: perfil.centrado ?? null,
    extremos: perfil.extremos ?? null,
    tipo: perfil.tipo ?? null,
    color: perfil.color ?? null,
  }
}
