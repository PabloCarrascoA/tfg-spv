import { useEffect, useRef, useState } from 'react'
import { FiArrowDown, FiArrowUp, FiTrash2, FiX } from 'react-icons/fi'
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

function Observaciones({ fila, cerrar }) {
  const dialogo = useRef(null)
  const [texto, setTexto] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    dialogo.current.showModal()
    let activo = true
    consultarRegistro(`/${fila.id}/observaciones`)
      .then(datos => { if (activo) setTexto(datos.observaciones) })
      .catch(err => { if (activo) setError(err.message) })
    return () => { activo = false }
  }, [fila.id])

  return (
    <dialog ref={dialogo} aria-labelledby="titulo-observaciones" onCancel={cerrar}>
      <header>
        <h3 id="titulo-observaciones">Observaciones de la línea</h3>
        <button aria-label="Cerrar" onClick={cerrar}><FiX /></button>
      </header>
      <p>{fila.nombre_cliente} · {documento(fila)}</p>
      <p>{fila.banda}</p>
      {error ? <p role="alert">{error}</p> :
        <pre>{texto === null ? 'Cargando…' : texto || 'Sin observaciones.'}</pre>}
    </dialog>
  )
}

export default function RegistroView() {
  const [filas, setFilas] = useState(null)
  const [cliente, setCliente] = useState(null)
  const [tipo, setTipo] = useState('')
  const [descendente, setDescendente] = useState(true)
  const [detalle, setDetalle] = useState(null)
  const [borrando, setBorrando] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let activo = true
    consultarRegistro()
      .then(datos => { if (activo) setFilas(datos) })
      .catch(err => { if (activo) setError(err.message) })
    return () => { activo = false }
  }, [])

  async function eliminar(fila) {
    if (!window.confirm(`¿Eliminar la línea de ${fila.banda} de ${documento(fila)} y sus observaciones del registro local? El documento de Isbue se conserva.`)) return
    setBorrando(true)
    setError('')
    try {
      await consultarRegistro('/' + fila.id, 'DELETE')
      setFilas(previas => previas.filter(item => item.id !== fila.id))
    } catch (err) {
      setError(err.message)
    } finally {
      setBorrando(false)
    }
  }

  if (!filas) return error ? <p role="alert">{error}</p> : <p role="status">Cargando registro…</p>

  // La API entrega los movimientos más recientes primero.
  const clientes = new Map()
  const envios = new Map()
  for (const fila of filas) {
    const id = fila.cliente_id ?? fila.nombre_cliente
    if (!clientes.has(id)) clientes.set(id, { id, nombre: fila.nombre_cliente })
    if (cliente && cliente.id !== id) continue
    if (tipo && fila.tipo !== tipo) continue
    if (!envios.has(fila.envio_id)) envios.set(fila.envio_id, [])
    envios.get(fila.envio_id).push(fila)
  }
  const grupos = [...envios.values()]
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
          {filas.length ? 'No hay envíos con estos filtros.' : 'Todavía no hay envíos registrados.'}
        </p>}
        {grupos.map(lineas => {
          const envio = lineas[0]
          return (
            <article key={envio.envio_id} className="selector-card">
              <header>
                <h3>{envio.nombre_cliente}</h3>
                <strong>{documento(envio)}</strong>
              </header>
              <div className="registro-tabla">
                <table>
                  <thead><tr>
                    <th>Banda</th><th>Ancho (mm)</th><th>Largo (mm)</th><th>Total documento</th>
                    <th>Fecha y hora</th><th>Tipo</th><th>Mensaje de envío</th><th>Acciones</th>
                  </tr></thead>
                  <tbody>{lineas.map((fila, indice) => (
                    <tr key={fila.id} onClick={() => setDetalle(fila)}>
                      <td><button className="registro-banda" title="Ver observaciones">{fila.cantidad} × {fila.banda}</button></td>
                      <td>{fila.ancho ?? '—'}</td>
                      <td>{fila.largo ?? '—'}</td>
                      {indice === 0 && <>
                        <td rowSpan={lineas.length}><strong>{euros.format(fila.precio_total)}</strong></td>
                        <td rowSpan={lineas.length}>{fechaHora.format(new Date(fila.fecha))}</td>
                        <td rowSpan={lineas.length}>{fila.tipo === 'pedido' ? 'Pedido' : 'Presupuesto'}</td>
                        <td rowSpan={lineas.length} className="registro-mensaje">
                          <strong className={fila.estado}>{estados[fila.estado]}</strong>{fila.mensaje}
                        </td>
                      </>}
                      <td><button className="registro-borrar" disabled={borrando}
                        onClick={e => { e.stopPropagation(); eliminar(fila) }}>
                        <FiTrash2 /> Eliminar
                      </button></td>
                    </tr>
                  ))}</tbody>
                </table>
              </div>
            </article>
          )
        })}
      </div>
      {detalle && <Observaciones fila={detalle} cerrar={() => setDetalle(null)} />}
    </div>
  )
}
