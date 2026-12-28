import LoginView from './pages/login/LoginView'
import { identificar, solicitar } from './services/sesion'
import { lazy, Suspense, useState, useEffect } from 'react'
import RegistroView from './pages/registro/RegistroView'
import DescuentosView from './pages/descuentos/DescuentosView'
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom'
import Layout from './components/layout/Layout'

import HomeView from './pages/home/HomeView'

import BandaView from './pages/bandas/bandaView'
import BandaConfigView from './pages/bandas/configuracion/BandaConfigView'
import PerfilLConfigView from './pages/bandas/configuracion/PerfilLConfigView'
import PerfilTConfigView from './pages/bandas/configuracion/PerfilTConfigView'
import RunerConfigView from './pages/bandas/configuracion/RunerConfigView'
import PerforacionesConfigView from './pages/bandas/configuracion/PerforacionesConfigView'
import OndasConfigView from './pages/bandas/configuracion/OndasConfigView'
import ResumenView from './pages/bandas/ResumenView/ResumenView'

import ImporterView from './pages/importer/ImporterView'

import ExporterView from './pages/exporter/ExporterView'

import CarritoPedidosView from './pages/carrito/CarritoPedidosView'

const EstadisticasView = lazy(() => import('./pages/estadisticas/EstadisticasView'))

function App() {
  return <BrowserRouter><Aplicacion /></BrowserRouter>
}

function notificarCambio() {
  const canal = new BroadcastChannel('spv-sesion')
  canal.postMessage('cambio')
  canal.close()
}

function Aplicacion() {
  const [sesion, setSesion] = useState()
  const [aviso, setAviso] = useState('')
  const navigate = useNavigate()
  const { pathname, state } = useLocation()

  useEffect(() => {
    let vigente = true
    const canal = new BroadcastChannel('spv-sesion')
    canal.onmessage = () => window.location.replace('/')
    function restaurar(evento) {
      if (evento.persisted) window.location.reload()
    }
    window.addEventListener('pageshow', restaurar)
    identificar().then(datos => {
      if (vigente) setSesion(datos)
    }).catch(() => {
      if (vigente) {
        setAviso('No se pudo comprobar la sesión. Inténtalo de nuevo.')
        setSesion(null)
      }
    })
    return () => {
      vigente = false
      canal.close()
      window.removeEventListener('pageshow', restaurar)
    }
  }, [])

  useEffect(() => {
    if (!sesion) return
    function terminar(evento) {
      setSesion(null)
      setAviso(evento?.detail || 'Tu sesión ha caducado. Vuelve a iniciar sesión.')
    }
    const reloj = setTimeout(terminar, Math.max(0, sesion.expira * 1000 - Date.now()))
    window.addEventListener('sesion:fin', terminar)
    return () => {
      clearTimeout(reloj)
      window.removeEventListener('sesion:fin', terminar)
    }
  }, [sesion])

  function acceder(datos) {
    setAviso('')
    setSesion(datos)
    notificarCambio()
    navigate('/', { replace: true })
  }

  async function salir() {
    if (!window.confirm('¿Quieres cerrar la sesión de ' + sesion.correo + '?')) return
    try {
      const respuesta = await solicitar('/api/auth/logout', { method: 'POST' })
      if (!respuesta.ok) throw new Error()
      setSesion(null)
      notificarCambio()
      setAviso('')
    } catch {
      window.alert('No se ha podido confirmar el cierre de sesión. Recarga la página.')
    }
  }

  if (sesion === undefined) return <main className="acceso" role="status">Comprobando sesión…</main>
  if (!sesion) return pathname === '/login'
    ? <LoginView alAcceder={acceder} aviso={aviso} />
    : <Navigate to="/login" replace />
  if (pathname === '/login' || (state && state.autor !== sesion.correo)) {
    return <Navigate to="/" replace />
  }
  if ((pathname.startsWith('/banda/configurar/') || pathname === '/resumen') && !state?.seleccion) {
    return <Navigate to="/banda" replace />
  }

  return (
    <Layout correo={sesion.correo} salir={salir}>
      <Routes>
        <Route path="/" element={<HomeView />} />
        <Route path="/banda" element={<BandaView correo={sesion.correo} />} />
        <Route path="/banda/configurar/banda" element={<BandaConfigView />} />
        <Route path="/banda/configurar/perfil-longitudinal" element={<PerfilLConfigView />} />
        <Route path="/banda/configurar/perfil-transversal" element={<PerfilTConfigView />} />
        <Route path="/banda/configurar/runer" element={< RunerConfigView/>} />
        <Route path="/banda/configurar/perforaciones" element={<PerforacionesConfigView />} />
        <Route path="/banda/configurar/ondas" element={<OndasConfigView />} />
        <Route path="/resumen" element={<ResumenView />}/>
        <Route path="/estadisticas" element={
          <Suspense fallback={<p role="status">Cargando estadísticas…</p>}>
            <EstadisticasView />
          </Suspense>
        } />
        <Route path="/registro" element={<RegistroView />} />
        <Route path="/descuentos" element={<DescuentosView />} />
        <Route path="/importer" element={<ImporterView />}/>
        <Route path="/exporter" element={<ExporterView />}/>
        <Route path="/carrito" element={<CarritoPedidosView />}/>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Layout>
  )
}

export default App
