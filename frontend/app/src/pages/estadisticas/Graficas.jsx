import { moneda, porcentaje } from './formato'
import { useRef } from 'react'
import { FiChevronRight, FiX } from 'react-icons/fi'
import { CartesianGrid, Line, LineChart, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

const colores = ['#335e83', '#14867d', '#d09034', '#8265ae', '#c65e61', '#8297aa']
const meses = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
export function Evolucion({ datos, desde, hasta }) {
  const inicio = Number(desde.slice(5, 7))
  const fin = Number(hasta.slice(5, 7))
  const puntos = datos.map((mes, i) => {
    const incluido = i + 1 >= inicio && i + 1 <= fin
    return {
      mes: meses[i],
      pedidos: incluido ? mes.pedidos : null,
      ventas: incluido ? mes.importe / 100 : null,
    }
  })
  return (
    <section>
      <h3>Evolución de pedidos · {desde.slice(0, 4)}</h3>
      <div className="leyenda-evolucion"><span>Importe (€)</span><span>Nº de pedidos</span></div>
      <div className="grafica-meses">
        <ResponsiveContainer width="100%" height={225}>
          <LineChart data={puntos} margin={{ top: 10, left: 0, right: 0, bottom: 0 }}>
            <CartesianGrid vertical={false} stroke="#e5ebf1" />
            <XAxis dataKey="mes" interval={0} tickLine={false} axisLine={false} />
            <YAxis yAxisId="euros" tick={{ fill: colores[0] }} width={65} axisLine={false} tickLine={false}
              tickFormatter={v => v.toLocaleString('es-ES', { notation: 'compact' })} />
            <YAxis yAxisId="cantidad" tick={{ fill: colores[1] }} orientation="right" width={36}
              allowDecimals={false} axisLine={false} tickLine={false} />
            <Tooltip formatter={(valor, nombre) => nombre === 'Importe' ? moneda.format(valor) : valor} />
            <Line yAxisId="euros" dataKey="ventas" name="Importe" stroke={colores[0]} strokeWidth={3} isAnimationActive={false} />
            <Line yAxisId="cantidad" dataKey="pedidos" name="Pedidos" stroke={colores[1]} strokeWidth={2}
              strokeDasharray="5 4" dot={{ r: 2 }} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}

export function Circular({ entradas, total, unidad, abrirOtros }) {
  if (!total) return <p className="sin-datos">Sin datos para este periodo.</p>
  const datos = entradas.map((item, i) => ({ ...item, fill: colores[i] }))
  return (
    <div className="circular">
      <div className="anillo">
        <PieChart width={160} height={160}>
          <Pie data={datos} dataKey="valor" nameKey="nombre" innerRadius={54} outerRadius={76}
            isAnimationActive={false} startAngle={90} endAngle={-270}
            onClick={sector => { if (sector.otros) abrirOtros() }} />
        </PieChart>
        <div><strong>{total}</strong>{unidad}</div>
      </div>
      <ul>
        {datos.map(item => {
          const contenido = <>
            <i style={{ background: item.fill }} />
            <span>{item.nombre}{item.otros && <FiChevronRight />}</span>
            <b>{item.valor}</b>
            <span>{porcentaje(item.valor, total)}</span>
          </>
          return <li key={item.id}>{item.otros
            ? <button onClick={abrirOtros}>{contenido}</button>
            : <div>{contenido}</div>}</li>
        })}
      </ul>
    </div>
  )
}

export function Principales({ ranking, pedidos }) {
  const dialogo = useRef(null)
  const clientes = [...ranking].sort((a, b) => b.pedidos - a.pedidos)
  const entradas = clientes.slice(0, 5).map(c => ({ ...c, valor: c.pedidos }))
  if (clientes.length > 5) {
    const valor = clientes.slice(5).reduce((suma, c) => suma + c.pedidos, 0)
    entradas.push({ id: 'otros', nombre: 'Otros', valor, otros: true })
  }
  return (
    <section>
      <h3>Clientes principales por pedidos</h3>
      <Circular entradas={entradas} total={pedidos} unidad="pedidos" abrirOtros={() => dialogo.current.showModal()} />
      <dialog ref={dialogo} aria-label="Otros clientes">
        <header><h3>Otros clientes · puestos 6 a {Math.min(15, clientes.length)}</h3>
          <button aria-label="Cerrar" onClick={() => dialogo.current.close()}><FiX /></button>
        </header>
        <table>
          <thead><tr><th>Cliente</th><th>Pedidos</th><th>% del total</th></tr></thead>
          <tbody>{clientes.slice(5, 15).map(c => (
            <tr key={c.id}><td>{c.nombre}</td><td>{c.pedidos}</td><td>{porcentaje(c.pedidos, pedidos)}</td></tr>
          ))}</tbody>
        </table>
      </dialog>
    </section>
  )
}

export function Bandas({ bandas }) {
  return (
    <section>
      <h3>Bandas más utilizadas · unidades</h3>
      {!bandas.length && <p className="sin-datos">Sin bandas en este periodo.</p>}
      {bandas.map(b => (
        <div key={b.banda} className="barra-banda">
          <span>{b.banda}</span><b>{b.unidades}</b>
          <div><div style={{ width: (100 * b.unidades / bandas[0].unidades) + '%' }} /></div>
        </div>
      ))}
    </section>
  )
}
