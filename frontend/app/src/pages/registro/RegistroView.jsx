import { useEffect, useRef, useState } from 'react'
import { FiArrowDown, FiArrowUp, FiEyeOff, FiX } from 'react-icons/fi'
import AutocompleteCliente from '../../components/common/AutocompleteCliente'
import { consultarRegistro } from '../../services/api'
import './registro.css'

const estados = {
  completado: 'Completado',
  parcial: 'Parcial',
  fallido: 'Fallido',
  sin_confirmar: 'Sin confirmar',
}
const euros = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' })
const fechaHora = new Intl.DateTimeFormat('es-ES', { dateStyle: 'short', timeStyle: 'medium' })

function documento(fila) {
  const tipo = fila.tipo === 'presupuesto' ? 'Presupuesto' : 'Pedido'
  return fila.cod_pedido ? `${tipo} nº ${fila.cod_pedido}` : `${tipo} sin código`
}

function Observaciones({ envio, linea, cerrar }) {
  const dialogo = useRef(null)
  const [texto, setTexto] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    dialogo.current.showModal()
    let activo = true
    consultarRegistro(`/${linea.id}/observaciones`)
      .then(datos => { if (activo) setTexto(datos.observaciones) })
      .catch(err => { if (activo) setError(err.message) })
    return () => { activo = false }
  }, [linea.id])

  return (
    <dialog ref={dialogo} aria-labelledby="titulo-observaciones" onCancel={cerrar}>
      <header>
        <h3 id="titulo-observaciones">Observaciones de la línea</h3>
        <button aria-label="Cerrar" onClick={cerrar}><FiX /></button>
      </header>
      <p>{envio.nombre_cliente} · {documento(envio)}</p>
      <p>{linea.banda}</p>
      {error ? <p role="alert">{error}</p> :
        <pre>{texto === null ? 'Cargando…' : texto || 'Sin observaciones.'}</pre>}
    </dialog>
  )
}

export default function RegistroView() {
  const [envios, setEnvios] = useState(null)
  const [cliente, setCliente] = useState(null)
  const [tipo, setTipo] = useState('')
  const [descendente, setDescendente] = useState(true)
  const [detalle, setDetalle] = useState(null)
  const [borrando, setBorrando] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let activo = true
    consultarRegistro()
      .then(datos => { if (activo) setEnvios(datos) })
      .catch(err => { if (activo) setError(err.message) })
    return () => { activo = false }
  }, [])

  async function eliminar(envio, linea) {
    if (!window.confirm(`¿Ocultar la línea de ${linea.banda} de ${documento(envio)} en el registro local? Se conservará en las estadísticas y en Isbue.`)) return
    setBorrando(true)
    setError('')
    try {
      await consultarRegistro('/' + linea.id, 'DELETE')
      setEnvios(previos => previos.map(item => {
        if (item.id !== envio.id) return item
        return { ...item, lineas: item.lineas.filter(actual => actual.id !== linea.id) }
      }).filter(item => item.lineas.length))
    } catch (err) {
      setError(err.message)
    } finally {
      setBorrando(false)
    }
  }

  if (!envios) return error ? <p role="alert">{error}</p> : <p role="status">Cargando registro…</p>

  // La API entrega los movimientos más recientes primero.
  const clientes = new Map()
  const grupos = []
  for (const envio of envios) {
    const id = envio.cliente_id ?? envio.nombre_cliente
    if (!clientes.has(id)) clientes.set(id, { id, nombre: envio.nombre_cliente })
    if (cliente && cliente.id !== id) continue
    if (tipo && envio.tipo !== tipo) continue
    grupos.push(envio)
  }
  if (!descendente) grupos.reverse()

  return (
    <div className="registro">
      <h2 className="content-title">Registro de envíos</h2>
      <section className="selector-card registro-filtros" aria-label="Filtros">
        <div>
          <h3>Cliente</h3>
          <AutocompleteCliente opciones={[...clientes.values()]} cliente={cliente}
            onSeleccionar={setCliente} placeholder="Buscar cliente por nombre" />
        </div>
        <button onClick={() => setDescendente(!descendente)}
          aria-label={descendente ? 'Ordenar del más antiguo al más reciente' : 'Ordenar del más reciente al más antiguo'}>
          Fecha {descendente ? <FiArrowDown /> : <FiArrowUp />}
        </button>
        <label>Tipo de documento
          <select className="form-select" value={tipo} onChange={e => setTipo(e.target.value)}>
            <option value="">Todos</option>
            <option value="pedido">Pedidos</option>
            <option value="presupuesto">Presupuestos</option>
          </select>
        </label>
      </section>
      {error && <p role="alert">{error}</p>}
      <div className="registro-lista">
        {!grupos.length && <p className="selector-card">
          {envios.length ? 'No hay envíos con estos filtros.' : 'Todavía no hay envíos registrados.'}
        </p>}
        {grupos.map(envio => (
          <article key={envio.id} className="selector-card registro-documento">
            <header>
              <div>
                <h3>{envio.nombre_cliente}</h3>
                <strong>{documento(envio)}</strong>
              </div>
              <div className="registro-meta">
                <span>Enviado por {envio.correo_usuario || "usuario sin identificar"}</span>
                <time dateTime={envio.fecha}>{fechaHora.format(new Date(envio.fecha))}</time>
                <span>{envio.lineas.length} {envio.lineas.length === 1 ? 'línea' : 'líneas'}</span>
              </div>
            </header>
            <div className="registro-tabla">
              <table aria-label={documento(envio)}>
                <thead><tr>
                  <th>Banda</th><th>Ancho (mm)</th><th>Largo (mm)</th><th>Cantidad</th>
                  <th>Precio unitario</th><th>Importe línea</th><th>Acciones</th>
                </tr></thead>
                <tbody>{envio.lineas.map(linea => (
                  <tr key={linea.id} onClick={() => setDetalle({ envio, linea })}>
                    <td><button className="registro-banda" title="Ver observaciones">{linea.banda}</button></td>
                    <td>{linea.ancho ?? '—'}</td>
                    <td>{linea.largo ?? '—'}</td>
                    <td>{linea.cantidad}</td>
                    <td>{linea.precio_unitario == null ? 'Sin dato' : euros.format(linea.precio_unitario)}</td>
                    <td><strong>{linea.importe_linea == null ? 'Sin dato' : euros.format(linea.importe_linea)}</strong></td>
                    <td><button className="registro-borrar" disabled={borrando}
                      onClick={e => { e.stopPropagation(); eliminar(envio, linea) }}>
                      <FiEyeOff /> Ocultar
                    </button></td>
                  </tr>
                ))}</tbody>
              </table>
            </div>
            <footer>
              <div className="registro-mensaje">
                <strong className={envio.estado}>{estados[envio.estado]}</strong>{envio.mensaje}
              </div>
              <div className="registro-total">
                Total original del {envio.tipo}
                <strong>{euros.format(envio.precio_total)}</strong>
              </div>
            </footer>
          </article>
        ))}
      </div>
      {detalle && <Observaciones envio={detalle.envio} linea={detalle.linea} cerrar={() => setDetalle(null)} />}
    </div>
  )
}
