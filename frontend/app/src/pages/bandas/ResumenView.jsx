import { useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { anteriorRuta } from './BandaWizard'
import { calcularPedido } from '../../services/api'
import { añadirLineaCarrito } from '../../services/api'
import { guardarClienteCarrito } from '../../services/api'
import { FiCalendar, FiShoppingBag } from 'react-icons/fi'

import { construirPayload } from './construirPayload'
import ResumenBanda from './componentes-resumen/ResumenBanda'
import ResumenPerfilLongitudinal from './componentes-resumen/ResumenPerfilLongitudinal'
import ResumenPerfilTransversal from './componentes-resumen/ResumenPerfilTransversal'
import ResumenRuner from './componentes-resumen/ResumenRuner'
import ResumenPerforacion from './componentes-resumen/ResumenPerforacion'
import ResumenOnda from './componentes-resumen/ResumenOnda'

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
            <span>Banda: {resultado.banda?.articulo?.codigo_barras}</span>
            <span className="resumen-precio-total">Precio Total: <strong>{resultado.precio_total} €</strong></span>
          </div>
          <span className="resumen-cliente">{state.cliente?.nombre ?? '[Sin cliente]'}</span>
        </div>

        <hr className="resumen-divider" />

        <p className="resumen-secciones-label">Configuraciones:</p>

        {/* grid de secciones — 2 columnas */}
        <div className="resumen-secciones">

          <div className="resumen-seccion">
            <p className="resumen-seccion-titulo">1. Banda cortada y empalme</p>
            <ResumenBanda banda={resultado.banda} configuracion={state.banda} />
          </div>
          <div className="resumen-seccion">
            <p className="resumen-seccion-titulo">2. Perfiles Longitudinales</p>
            <ResumenPerfilLongitudinal perfil={resultado.perfilL} configuracion={state.perfilL} />
          </div>
          <div className="resumen-seccion">
            <p className="resumen-seccion-titulo">3. Perfiles Transversales</p>
            <ResumenPerfilTransversal perfil={resultado.perfilT} configuracion={state.perfilT} />
          </div>
          <div className="resumen-seccion">
            <p className="resumen-seccion-titulo">4. Runer</p>
            <ResumenRuner runer={resultado.runer} configuracion={state.runer} />
          </div>
          <div className="resumen-seccion">
            <p className="resumen-seccion-titulo">5. Perforaciones</p>
            <ResumenPerforacion perforacion={resultado.perforacion} configuracion={state.perforaciones} />
          </div>
          <div className="resumen-seccion">
            <p className="resumen-seccion-titulo">6. Ondas</p>
            <ResumenOnda onda={resultado.onda} />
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

export default ResumenView
