import { useEffect, useState } from 'react'
import { FaEuroSign } from 'react-icons/fa'
import { FiFileText, FiShoppingBag, FiUsers } from 'react-icons/fi'
import AutocompleteCliente from '../../components/common/AutocompleteCliente'
import { getEstadisticas } from '../../services/api'
import { Bandas, Circular, Evolucion, Principales } from './Graficas'
import { euros, porcentaje } from './formato'
import './estadisticas.css'

const actual = new Intl.DateTimeFormat('es-ES', { year: 'numeric', timeZone: 'Europe/Madrid' }).format(new Date())
const estados = {
  completado: 'Completados', parcial: 'Parciales', fallido: 'Fallidos', sin_confirmar: 'Sin confirmar',
}

function Panel({ datos, filtros }) {
  const { importe, pedidos, presupuestos, ranking } = datos
  const intentos = Object.values(datos.estados).reduce((a, b) => a + b, 0)
  const indicadores = [
    ['Importe de pedidos', euros(importe), <FaEuroSign />],
    ['Pedidos', pedidos, <FiShoppingBag />],
    ['Presupuestos', presupuestos, <FiFileText />],
    ['Clientes con pedidos', ranking.length, <FiUsers />],
  ]
  return <>
    <div className="indicadores">
      {indicadores.map(([titulo, valor, icono]) => (
        <section key={titulo}><span>{titulo}</span>{icono}<strong>{valor}</strong></section>
      ))}
    </div>
    <div className="estadisticas-graficas">
      <Evolucion datos={datos.meses} desde={filtros.desde} hasta={filtros.hasta} />
      <section>
        <h3>Pedidos y presupuestos</h3>
        <Circular total={pedidos + presupuestos} unidad="documentos" entradas={[
          { id: 'pedidos', nombre: 'Pedidos', valor: pedidos },
          { id: 'presupuestos', nombre: 'Presupuestos', valor: presupuestos },
        ]} />
      </section>
      <Principales ranking={ranking} pedidos={pedidos} />
      <Bandas bandas={datos.bandas} />
    </div>
    <section>
      <h3>Ranking de clientes por importe</h3>
      {ranking.length ? <div className="tabla-ranking">
        <table>
          <thead><tr><th>Cliente</th><th>Pedidos</th><th>Unidades</th><th>Importe total</th><th>% del importe</th></tr></thead>
          <tbody>{ranking.map(c => (
            <tr key={c.id}>
              <td>{c.nombre}</td><td>{c.pedidos}</td><td>{c.unidades}</td>
              <td><strong>{euros(c.importe)}</strong></td><td>{porcentaje(c.importe, importe)}</td>
            </tr>
          ))}</tbody>
        </table>
      </div> : <p className="sin-datos">Sin pedidos completados en este periodo.</p>}
    </section>
    <section>
      <h3>Estado de los envíos a Isbue · {intentos} en total</h3>
      <div className="estadisticas-estados">
        {Object.entries(estados).map(([id, titulo]) => (
          <div key={id} className={id}>
            <span>{titulo}</span><strong>{datos.estados[id]}</strong>
            <small>{porcentaje(datos.estados[id], intentos)}</small>
          </div>
        ))}
      </div>
    </section>
  </>
}

function periodo(anio) {
  return { desde: anio + '-01-01', hasta: anio + '-12-31' }
}

export default function EstadisticasView() {
  const [cliente, setCliente] = useState(null)
  const [anio, setAnio] = useState(actual)
  const [fechas, setFechas] = useState(periodo(actual))
  const [filtros, setFiltros] = useState(periodo(actual))
  const [datos, setDatos] = useState(null)
  const [error, setError] = useState('')
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    const controlador = new AbortController()
    getEstadisticas(filtros, controlador.signal)
      .then(respuesta => {
        if (!controlador.signal.aborted) {
          setDatos(respuesta)
          setCargando(false)
        }
      })
      .catch(() => {
        if (!controlador.signal.aborted) {
          setError('No se pudieron cargar las estadísticas. Vuelve a pulsar Filtrar.')
          setCargando(false)
        }
      })
    return () => controlador.abort()
  }, [filtros])

  function filtrar(e) {
    e.preventDefault()
    setError('')
    setCargando(true)
    setFiltros({ ...fechas, cliente: cliente?.id ?? '' })
  }

  return (
    <div className="estadisticas">
      <h2 className="content-title">Estadísticas</h2>
      <p>Los indicadores comerciales incluyen documentos completados. Los importes corresponden a pedidos.</p>
      <form onSubmit={filtrar}>
        <div>Cliente
          <AutocompleteCliente opciones={datos?.clientes ?? []} cliente={cliente}
            onSeleccionar={setCliente} placeholder="Todos los clientes" />
        </div>
        <label>Año
          <select value={anio} onChange={e => {
            setAnio(e.target.value)
            setFechas(periodo(e.target.value))
          }}>
            {(datos?.anios ?? [actual]).map(a => <option key={a}>{a}</option>)}
          </select>
        </label>
        <label>Desde
          <input type="date" required min={periodo(anio).desde} max={periodo(anio).hasta} value={fechas.desde}
            onChange={e => setFechas({ ...fechas, desde: e.target.value })} />
        </label>
        <label>Hasta
          <input type="date" required min={fechas.desde} max={periodo(anio).hasta} value={fechas.hasta}
            onChange={e => setFechas({ ...fechas, hasta: e.target.value })} />
        </label>
        <button disabled={cargando}>Filtrar</button>
      </form>
      {error ? <p role="alert">{error}</p> : cargando ? <p role="status">Cargando estadísticas…</p> :
        <Panel datos={datos} filtros={filtros} />}
    </div>
  )
}
