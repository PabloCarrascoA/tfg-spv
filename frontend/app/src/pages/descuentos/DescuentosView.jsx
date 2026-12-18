import { useEffect, useRef, useState } from 'react'
import { FiEdit2, FiPlus, FiTrash2 } from 'react-icons/fi'
import AutocompleteCliente from '../../components/common/AutocompleteCliente'
import { consultarDescuentos } from '../../services/api'
import './descuentos.css'

const secciones = {
  bandas: 'Bandas',
  perfiles_longitudinales: 'Perfiles longitudinales',
  perfiles_transversales: 'Perfiles transversales',
  perfiles_transversales_tresbolillo: 'Perfiles transversales a tresbolillo',
  runers: 'Runers',
  perforaciones: 'Perforaciones',
  ondas: 'Ondas',
}

const niveles = { global: 'Toda la sección', familia: 'Familia', individual: 'Modelo específico' }
const porcentaje = valor => Number((valor * 100).toFixed(10))

const normalizarFamilia = tipo => tipo.trim().replace(/\s+/g, ' ').toLowerCase()

function opcionesFamilia(catalogo) {
  const familias = new Map()
  for (const { tipo } of catalogo ?? []) {
    const clave = normalizarFamilia(tipo ?? '')
    if (clave && !familias.has(clave)) familias.set(clave, tipo.trim().replace(/\s+/g, ' '))
  }
  return [...familias.values()].sort((a, b) => a.localeCompare(b, 'es')).map(tipo => [tipo, tipo])
}

function Formulario({ cliente, fila, cancelar, guardar }) {
  const [tabla, setTabla] = useState(fila?.tabla ?? '')
  const modeloAntiguo = fila?.nivel === 'individual' && fila.tabla !== 'bandas'
  const [nivel, setNivel] = useState(modeloAntiguo ? '' : fila?.nivel ?? 'global')
  const [codigo, setCodigo] = useState(fila?.codigo_producto ?? '')
  const [importe, setImporte] = useState(fila ? porcentaje(fila.descuento) : '')
  const [catalogo, setCatalogo] = useState(null)
  const [error, setError] = useState('')
  const [guardando, setGuardando] = useState(false)
  const modal = useRef(null)

  useEffect(() => {
    modal.current?.showModal()
  }, [])

  useEffect(() => {
    if (!tabla || !nivel || nivel === 'global') return
    let activo = true
    consultarDescuentos('catalogo/' + tabla)
      .then(datos => { if (activo) setCatalogo(datos) })
      .catch(err => { if (activo) setError(err.message) })
    return () => { activo = false }
  }, [tabla, nivel])

  function cambiarAmbito(seccion, alcance) {
    setTabla(seccion)
    setNivel(alcance)
    setCodigo('')
    setCatalogo(null)
    setError('')
  }

  async function enviar(evento) {
    evento.preventDefault()
    if (guardando) return
    setGuardando(true)
    setError('')
    try {
      const ruta = cliente.id + (fila ? '/' + fila.id : '') + '?cod=' + encodeURIComponent(cliente.cod)
      const filas = await consultarDescuentos(ruta, {
        method: fila ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tabla, nivel, codigo_producto: nivel === 'global' ? null : codigo,
          descuento: Number(importe) / 100,
        }),
      })
      guardar(filas)
    } catch (err) {
      setError(err.message)
      setGuardando(false)
    }
  }

  const opciones = nivel === 'familia'
    ? opcionesFamilia(catalogo)
    : (catalogo ?? []).map(item => [String(item.codigo),
        [item.codigo, item.descripcion ?? item.tipo, item.color].filter(Boolean).join(' · ')])
  const necesitaCodigo = nivel && nivel !== 'global'
  const seleccion = opciones.find(([valor]) => nivel === 'familia'
    ? normalizarFamilia(valor) === normalizarFamilia(codigo)
    : valor === codigo
  )?.[0] ?? ''
  const codigoValido = !necesitaCodigo || Boolean(seleccion)
  const formulario = (
    <form onSubmit={enviar}>
      <h3>{fila ? 'Editar descuento' : 'Añadir nuevo descuento'}</h3>
      <p className="content-subtitle">{cliente.nombre}</p>
      <fieldset disabled={guardando}>
        <label>Sección
          <select className="form-select" required value={tabla} onChange={e => cambiarAmbito(e.target.value, 'global')}>
            <option value="">Selecciona una sección</option>
            {Object.entries(secciones).map(([id, nombre]) => <option key={id} value={id}>{nombre}</option>)}
          </select>
        </label>
        <label>Aplicar a
          <select className="form-select" required disabled={!tabla || (tabla === 'perforaciones' && !!nivel)} value={nivel}
            onChange={e => cambiarAmbito(tabla, e.target.value)}>
            {!nivel && <option value="">Elige el nuevo alcance</option>}
            <option value="global">{niveles.global}</option>
            {tabla && tabla !== 'bandas' && tabla !== 'perforaciones' && <option value="familia">{niveles.familia}</option>}
            {tabla === 'bandas' && <option value="individual">{niveles.individual}</option>}
          </select>
        </label>
        {necesitaCodigo && <label>{nivel === 'familia' ? 'Familia' : 'Código del modelo'}
          <select className="form-select" required value={seleccion} onChange={e => setCodigo(e.target.value)}>
            <option value="">{!catalogo ? 'Cargando…' : opciones.length ? 'Selecciona una opción' : 'Sin opciones disponibles'}</option>
            {opciones.map(([valor, texto]) => <option key={valor} value={valor}>{texto}</option>)}
          </select>
        </label>}
        <label>Descuento (%)
          <input className="form-input" required type="number" min="0" max="100" step="any"
            value={importe} onChange={e => setImporte(e.target.value)} />
        </label>
      </fieldset>
      {error && <p role="alert">{error}</p>}
      <footer>
        <button type="button" disabled={guardando} onClick={cancelar}>Cancelar</button>
        <button className="principal" disabled={guardando || !codigoValido}>
          {guardando ? 'Guardando…' : fila ? 'Guardar cambios' : 'Guardar descuento'}
        </button>
      </footer>
    </form>
  )
  return fila ? (
    <dialog aria-label="Editar descuento" ref={modal} onCancel={e => guardando ? e.preventDefault() : cancelar()}>
      {formulario}
    </dialog>
  ) : formulario
}

function DescuentosCliente({ cliente, clientes }) {
  const [filas, setFilas] = useState(null)
  const [error, setError] = useState('')
  const [edicion, setEdicion] = useState(null)
  const [mensaje, setMensaje] = useState('')
  const [eliminando, setEliminando] = useState(false)
  const [errorBorrado, setErrorBorrado] = useState('')

  useEffect(() => {
    let activo = true
    consultarDescuentos(cliente ? cliente.id + '?cod=' + encodeURIComponent(cliente.cod) : '')
      .then(datos => { if (activo) setFilas(datos) })
      .catch(err => { if (activo) setError(err.message) })
    return () => { activo = false }
  }, [cliente])

  function abrir(fila) {
    setMensaje('')
    setEdicion(fila)
  }

  async function eliminar(fila) {
    const detalle = [secciones[fila.tabla], fila.codigo_producto].filter(Boolean).join(' · ')
    if (!window.confirm(`¿Eliminar el descuento del ${porcentaje(fila.descuento)} % de ${fila.nombre} en ${detalle}?`)) return
    setEliminando(true)
    setMensaje('')
    setErrorBorrado('')
    try {
      const consulta = new URLSearchParams({ cliente_id: fila.cliente_id, clave_cliente: fila.clave_cliente })
      await consultarDescuentos(`${fila.id}?${consulta}`, { method: 'DELETE' })
      setFilas(actuales => actuales.filter(item => item.id !== fila.id))
      setMensaje('Descuento eliminado.')
    } catch (err) {
      setErrorBorrado(err.message)
    } finally {
      setEliminando(false)
    }
  }

  if (error) return <p role="alert">{error}</p>
  if (!filas) return <p role="status">Cargando descuentos…</p>

  const porId = new Map(clientes.map(c => [String(c.id), c]))
  const porCodigo = new Map(clientes.map(c => [String(c.cod), c]))
  const descuentos = filas.map(fila => {
    const indice = fila.clave_cliente === 'id' ? porId : porCodigo
    const titular = cliente ?? indice.get(String(fila.cliente_id))
    const nombre = titular?.nombre ?? `Cliente (${fila.clave_cliente} ${fila.cliente_id})`
    return { ...fila, titular, nombre }
  })
  if (!cliente) descuentos.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'))

  return (
    <section className="selector-card">
      <h3>{cliente ? `Descuentos de ${cliente.nombre}` : 'Descuentos de todos los clientes'}</h3>
      {errorBorrado && <p role="alert">{errorBorrado}</p>}
      {filas.length ? <div className="tabla-descuentos">
        <table>
          <thead><tr>{!cliente && <th>Cliente</th>}<th>Sección</th><th>Aplicación</th><th>Descuento</th><th>Acciones</th></tr></thead>
          <tbody>{descuentos.map(fila => (
            <tr key={fila.id}>
              {!cliente && <td>{fila.nombre}</td>}
              <td>{secciones[fila.tabla] ?? fila.tabla}</td>
              <td>{niveles[fila.nivel]} {fila.nivel !== 'global' && fila.codigo_producto}</td>
              <td>{porcentaje(fila.descuento).toLocaleString('es-ES', { maximumFractionDigits: 10 })} %</td>
              <td><div className="acciones-descuento">
                <button disabled={eliminando || !fila.titular} onClick={() => abrir(fila)}><FiEdit2 /> Editar</button>
                <button className="eliminar" disabled={eliminando} onClick={() => eliminar(fila)}><FiTrash2 /> Eliminar</button>
              </div></td>
            </tr>
          ))}</tbody>
        </table>
      </div> : <p>{cliente ? 'Este cliente todavía no tiene descuentos de material.' : 'No hay descuentos de material registrados.'}</p>}
      {mensaje && <p role="status">{mensaje}</p>}
      {cliente && edicion !== 'nuevo' && <button className="principal" onClick={() => abrir('nuevo')}><FiPlus /> Añadir nuevo descuento</button>}
      {edicion && <Formulario key={edicion.id ?? 'nuevo'} cliente={cliente ?? edicion.titular}
        fila={edicion === 'nuevo' ? null : edicion} cancelar={() => setEdicion(null)}
        guardar={datos => {
          if (cliente) {
            setFilas(datos)
          } else {
            const actualizada = datos.find(item => item.id === edicion.id)
            setFilas(previas => previas.map(item => item.id === edicion.id ? actualizada : item))
          }
          setMensaje(edicion === 'nuevo' ? 'Descuento añadido.' : 'Descuento actualizado.')
          setEdicion(null)
        }} />}
    </section>
  )
}

export default function DescuentosView() {
  const [cliente, setCliente] = useState(null)
  const [clientes, setClientes] = useState([])
  return (
    <div className="descuentos">
      <h2 className="content-title">Descuentos de material</h2>
      <section className="selector-card">
        <h3>Cliente</h3>
        <AutocompleteCliente cliente={cliente} onSeleccionar={setCliente} onClientes={setClientes} placeholder="Buscar cliente por nombre" />
      </section>
      <DescuentosCliente key={cliente?.id ?? 'todos'} cliente={cliente} clientes={clientes} />
    </div>
  )
}
