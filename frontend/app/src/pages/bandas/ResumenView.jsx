import { useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { anteriorRuta } from './BandaWizard'
import { calcularPedido } from '../../services/api'
import { guardarPedido } from '../../services/api'
import { añadirLineaCarrito } from '../../services/api'
import { guardarClienteCarrito } from '../../services/api'
import { FiShoppingCart, FiCalendar, FiShoppingBag, FiEye } from 'react-icons/fi'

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

const formatoMedidaOnda = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 })

function getLabelAcotado(acotado) {
  return ACOTADOS.find(a => a.value === acotado)?.label ?? 'Canto banda / Centro perfil'
}

function getValorAcotado(perfilState, acotado) {
  const campo = CAMPO_POR_ACOTADO[acotado]
  return campo ? perfilState?.[campo] : null
}

function ResumenView() {
  const { state } = useLocation()
  const navigate = useNavigate()
  const [resultado, setResultado] = useState(null)
  const [cargando, setCargando]   = useState(true)
  const [error, setError]         = useState(null)

  const [guardando, setGuardando] = useState(false)
  const [modalAbierto, setModalAbierto] = useState(false)

  function handleConfirmar() {
    setModalAbierto(true)
  }



  // --- FUNCIÓN DE AÑADIR LÍNEA AL CARRITO ---

  async function handleAñadirLinea() {
    setModalAbierto(false)
    setGuardando(true)

    try {
      if (state.cliente) {
        await guardarClienteCarrito(state.cliente)
      }
      await añadirLineaCarrito(resultado, state)
      navigate('/banda', { state: {cliente: state.cliente } })
    } catch (err) {
      console.error('Error añadiendo línea al carrito:', err)
      setGuardando(false)
    }
  }

  useEffect(() => {
    const datos = construirPayload(state)
    console.log('DEBUG payload:', datos)
    calcularPedido(datos)
      .then(data => { setResultado(data); setCargando(false) })
      .catch(err  => { setError(err.message); setCargando(false) })
  }, [])

  if (cargando) return <div className="home-view"><p>Calculando...</p></div>
  if (error)    return <div className="home-view"><p>Error: {error}</p></div>

  const fecha = new Date().toLocaleDateString('es-ES')

  return (
    <div className="resumen-view">
      <h2 className="content-title">Resumen del pedido</h2>
      <p className="content-subtitle">Resultado de los presupuestos</p>

      <div className="resumen-card">

        {/* cabecera */}
        <div className="resumen-cabecera">
          <div className="resumen-cabecera-left">
            <span className="resumen-pedido-titulo"><FiShoppingBag size={11} /> Pedido</span>
            <span className="resumen-fecha"><FiCalendar size={11}/> {fecha}</span>
            <span>Banda: {resultado.banda?.codigo_barras}</span>
            <span className="resumen-precio-total">Precio Total: <strong>{resultado.precio_total} €</strong></span>
          </div>
          <span className="resumen-cliente">{state.cliente?.nombre ?? '[Sin cliente]'}</span>
        </div>

        <hr className="resumen-divider" />

        <p className="resumen-secciones-label">Configuraciones:</p>

        {/* grid de secciones — 2 columnas */}
        <div className="resumen-secciones">

          {/* 1. Banda */}
          <div className="resumen-seccion">
            <p className="resumen-seccion-titulo">1. Banda cortada y empalme</p>
            {state.banda?.banda?.codigo_barras ? (
              <ul className="resumen-lista">
                <li><strong>Banda: </strong>{state.banda.banda.codigo_barras} - {state.banda.banda.descripcion}</li>
                <li>Cantidad: {resultado.cantidad_bandas}</li>
                <li>Largo: {resultado.largo_banda} mm</li>
                <li>Ancho: {state.banda?.ancho} mm</li>
                <li style={{ marginBottom: '10px' }}><strong>Precio banda: </strong>{resultado.precio_banda} €</li>

                <li><strong>Empalme: </strong>{state.banda?.tipoEmpalme} — {state.banda?.subtipoEmpalme ?? 'Banda abierta'}</li>
                <li><strong>Precio empalme: </strong>{resultado.precio_empalme} €</li>
                {state.banda?.comentarios && <li>Comentarios: {state.banda.comentarios}</li>}
              </ul>
            ) : <NoConfigurado />}
          </div>

          {console.log('DEBUG tipo_empalme:', resultado.tipo_empalme)}

          {/* 2. Perfiles Longitudinales */}
          <div className="resumen-seccion">
            <p className="resumen-seccion-titulo">2. Perfiles Longitudinales</p>
            {resultado.codigo_perfil_superior || resultado.codigo_perfil_inferior ? (
              <ul className="resumen-lista">
                {resultado.codigo_perfil_superior && <>
                  <li style={{ fontWeight: 'bold' }}>Perfil superior: {state.perfilL?.superior?.tipo ?? 'No hay tipo disponible'}</li>
                  <li>Nº perfiles sup.: {resultado.n_perfiles_superior}</li>
                  <li>Distancia {getLabelAcotado(state.perfilL?.acotacionSuperior)} sup.: {getValorAcotado(state.perfilL?.superior, state.perfilL?.acotacionSuperior) ?? resultado.distancia_margen_superior} {state.perfilL?.inferior?.acotado !== 6 && "mm"}
                  </li>
                  <li>Precio perfil superior: {resultado.precio_perfilL_S} €</li>
                  <li style={{ marginBottom: '10px' }}>Color del perfil: {state.perfilL?.colorPerfilSuperior}</li>
                </>}

                {resultado.codigo_perfil_inferior && <>
                  <li style={{ fontWeight: 'bold' }}>Perfil inferior: {state.perfilL?.inferior?.tipo ?? 'No hay tipo disponible'}</li>
                  <li>Nº perfiles inf.: {resultado.n_perfiles_inferior}</li>
                  <li>
                    {state.perfilL?.inferior?.acotado !== 6 && <>Distancia </>} 
                    {getLabelAcotado(state.perfilL?.acotacionInferior)} inf.:
                    {getValorAcotado(state.perfilL?.inferior, state.perfilL?.acotacionInferior) ?? resultado.distancia_margen_inferior} 
                    {console.log('DEBUG acotado:', state.perfilL?.inferior?.acotado)}
                    {state.perfilL?.inferior?.acotado !== 6 && " mm"}
                  </li>
                  <li>Precio perfil inferior: {resultado.precio_perfilL_I} €</li>
                  <li style={{ marginBottom: '10px' }}>Color del perfil: {state.perfilL?.colorPerfilInferior}</li>
                </>}
                {resultado.codigo_perfil_superior && resultado.codigo_perfil_inferior && <li> <span style={{ fontWeight: 'bold '}}>Precio total perfiles:</span> {resultado.precio_perfilL_final} €</li>}
                {state.perfilL?.comentarios && <li>Comentarios: {state.perfilL.comentarios}</li>}
              </ul>
            ) : <NoConfigurado />}
          </div>

          {/* 3. Perfiles Transversales */}
          <div className="resumen-seccion">
            <p className="resumen-seccion-titulo">3. Perfiles Transversales</p>
            {resultado.codigo_perfilT && state.perfilT?.tresbolillo === false ? (
              
              <ul className="resumen-lista">
                <li><strong>Perfil: </strong>{state.perfilT?.tipoPerfilT}</li>
                <li>Nº de filas: {resultado.n_perfilesT}</li>
                <li>Color del perfil: {state.perfilT?.color}</li>
                <li>{resultado.n_hileras > 1 ? 'Ancho total del conjunto (perfiles + luz)' : 'Ancho del perfil'}: {resultado.ancho_perfilT} mm</li>
                {state.perfilT.distancia && <li>Distancia paso: {state.perfilT.distancia} mm</li>}
                <li>Margen lateral: {resultado.margen_lateral} mm</li>
                <li>Nº de perfiles por fila: {resultado.n_hileras}</li>
                {resultado.n_hileras > 1 && <>
                  <li>{resultado.n_hileras > 2 ? 'Ancho de los perfiles' : 'Ancho 1'}: {resultado.ancho1} mm</li>
                  {resultado.n_hileras <= 2 && <li>Ancho 2: {resultado.ancho2} mm</li>}
                  <li>Luz interior: {resultado.luz_interior} mm</li>
                </>}
                <li><strong>Precio perfiles: </strong>{resultado.precio_perfilT_final} €</li>
                {state.perfilT?.comentarios && <li>Comentarios: {state.perfilT.comentarios}</li>}
              </ul>

            ) : ((state.perfilT?.codigoPerfilTH1 || state.perfilT?.codigoPerfilTH2) && state.perfilT?.tresbolillo === true ? (

              <ul className="resumen-lista">
                <li style={{ marginBottom: '10px', fontWeight: 'bold' }}>TRESBOLILLO</li>
                
                <li style={{ marginBottom: '10px' }}>Número de hileras: {state.perfilT?.hilerasT}</li>
                <li><span style={{ fontWeight: 'bold' }}>HILERA 1:</span></li>
                <li>Perfil: {state.perfilT?.tipoPerfilTH1}</li>
                <li>Color del perfil: {state.perfilT?.colorH1}</li>
                <li>Ancho del perfil: {state.perfilT?.anchoPerfH1} mm</li>
                <li>Número de perfiles: {state.perfilT?.nPerfilesH1}</li>
                <li>Paso entre perfiles: {state.perfilT?.pasoH1} mm</li>
                <li>Margen lateral izquierdo: {state.perfilT?.margenIzqH1} mm</li>
                <li style={{ marginBottom: '10px' }}>Margen lateral derecho: {state.perfilT?.margenDerH1} mm</li>
                {state.perfilT?.hilerasT > 1 && <>
                  <li><span style={{ fontWeight: 'bold' }}>HILERA 2:</span></li>
                  <li>Perfil: {state.perfilT?.tipoPerfilTH2}</li>
                  <li>Color del perfil: {state.perfilT?.colorH2}</li>
                  <li>Ancho del perfil: {state.perfilT?.anchoPerfH2} mm</li>
                  <li>Número de perfiles: {state.perfilT?.nPerfilesH2}</li>
                  <li>Paso entre perfiles: {state.perfilT?.pasoH2} mm</li>
                  <li>Margen lateral izquierdo: {state.perfilT?.margenIzqH2} mm</li>
                  <li style={{ marginBottom: '10px' }}>Margen lateral derecho: {state.perfilT?.margenDerH2} mm</li>
                </>}
                <li>Precio perfiles: {resultado.precio_perfilT_tresbolillo_final} €</li>
                {console.log("DEGUB precio final tresbolillo:", resultado.precio_perfilT_tresbolillo_final)}
                {console.log("DEGUB array resultado:", resultado)}
                {state.perfilT?.comentarios && <li>Comentarios: {state.perfilT.comentarios}</li>}
              </ul>

              
                
            ) : (

            <NoConfigurado />

          )) 
          }
          </div>

          {/* 4. Runer */}
          <div className="resumen-seccion">
            <p className="resumen-seccion-titulo">4. Runer</p>
            {resultado.codigo_runer ? (
              <ul className="resumen-lista">
                <li><strong>Runer: </strong>{resultado.codigo_runer}</li>
                <li>Color del runer: {state.runer?.color}</li>
                <li>Nº runers: {resultado.n_perfiles_runer}</li>
                <li>Luz: {resultado.luz_runer} mm</li>
                <li>Margen: {resultado.margen_runer} mm</li>
                <li><strong>Precio runer: </strong>{resultado.precio_runer_final} €</li>
                {state.runer?.comentarios && <li>Comentarios: {state.runer.comentarios}</li>}
              </ul>
            ) : <NoConfigurado />}
          </div>

          {/* 5. Perforaciones */}
          <div className="resumen-seccion">
            <p className="resumen-seccion-titulo">5. Perforaciones</p>
            {resultado.agujeros_x_fila ? (
              <ul className="resumen-lista">
                <li>Agujeros por fila: {resultado.agujeros_x_fila}</li>
                <li>Filas: {resultado.filas_x_agujero}</li>
                <li>Diámetro: {resultado.diametro_perforacion} mm</li>
                <li style={{ marginBottom: '10px' }}>Paso entre filas: {resultado.paso_filas} mm</li>
                <li>Precio: {resultado.precio_perforaciones} €</li>
                {state.perforaciones?.comentarios && <li>Comentarios: {state.perforaciones.comentarios}</li>}
              </ul>
            ) : <NoConfigurado />}
          </div>

          {/* 6. Ondas */}
          <div className="resumen-seccion">
            <p className="resumen-seccion-titulo">6. Ondas</p>
            {resultado.onda ? (
              <ResumenOnda onda={resultado.onda} precio={resultado.precio_ondas_final} />
            ) : <NoConfigurado />}
          </div>

        </div>
      </div>

      {/* footer -> el botón de confirmar está pendiente*/}
      <div className="config-footer">
        <button className="btn-atras" onClick={() => navigate(anteriorRuta(state.seleccion, 'resumen'), { state })}>‹ Atrás</button>
        <button className="btn-continuar" onClick={handleConfirmar} disabled={guardando}>
          {guardando ? 'Guardando...' : 'Confirmar ›'}
        </button>
      </div>

      {modalAbierto && (
        <div className="modal-overlay" onClick={() => setModalAbierto(false)}>
          <div className="modal-contenido" onClick={e => e.stopPropagation()}>
            <h3 className="modal-titulo">¿Quieres añadir la línea configurada al carrito?</h3>
            <div className="modal-botones">
              <button
                className="btn-añadir-linea"
                onClick={handleAñadirLinea}
                disabled={guardando}
              >
                Añadir línea
              </button>
            </div>
          </div>
        </div>
      )}
      
    </div>
  )
}

function NoConfigurado() {
  return <p className="resumen-no-configurado">— No configurado —</p>
}

function ResumenOnda({ onda, precio }) {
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
      <li>Nº de filas: {onda.cantidad}</li>
      <li>Nº de ondas{continuidad} por fila: {onda.columnas}</li>
      <li>Onda: {identificacion}</li>
      {medidas.filter(([, valor]) => valor != null).map(([etiqueta, valor]) => (
        <li key={etiqueta}>{etiqueta}: {formatoMedidaOnda.format(valor)} mm</li>
      ))}
      <li>Precio: {precio} €</li>
      {onda.comentarios && <li>Comentarios: {onda.comentarios}</li>}
    </ul>
  )
}

function construirPayload(state) {
  const toFloat = val => parseFloat(val) || null
  const toFloatOnda = val => {
    const numero = parseFloat(val)
    return Number.isFinite(numero) ? numero : null
  }

  return {
    cliente:   state.cliente ?? null,
    //codigo_banda:     state.banda?.codigoBanda   ?? null,
    banda:            state.banda?.banda ?? null,
    cantidad_bandas:  state.banda?.cantidad      ?? 1,
    largo_banda:      toFloat(state.banda?.longitud),
    ancho_banda:      toFloat(state.banda?.anchoAjustado),
    tipo_empalme:     state.banda?.tipoEmpalme   ?? null,
    subtipo_empalme:  state.banda?.subtipoEmpalme ?? null,
    perfilL: state.perfilL ? {
      superior: sanearPerfilLongitudinal(state.perfilL.superior),
      inferior: sanearPerfilLongitudinal(state.perfilL.inferior),
      comentarios: state.perfilL.comentarios ?? null,
    } : null,
    perfilT: sanearPerfilT(state.perfilT),
    runer: state.runer?.codigoRuner ? {
      codigoRuner: state.runer.codigoRuner,
      cantidad: Number(state.runer.cantidad),
      margen: toFloat(state.runer.margen),
      luz: toFloat(state.runer.luz),
      anchoRuner: toFloat(state.runer.anchoRuner),
      comentarios: state.runer.comentarios ?? null,
      color: state.runer.color ?? null,
      tipo: state.runer.tipo ?? null,
    } : null,
    perforacion: state.perforaciones ? {
      agujerosPorFila: toFloat(state.perforaciones.agujerosPorFila),
      filas: toFloat(state.perforaciones.filas),
      diametro: toFloat(state.perforaciones.diametro) ?? 10,
    } : null,
    onda: state.onda?.codigoOnda ? {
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
    } : null,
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

export default ResumenView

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
