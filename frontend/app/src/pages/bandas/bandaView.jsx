import { useState, useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { getClientes, vaciarCarrito } from '../../services/api'
import { getClienteCarrito, vaciarClienteCarrito } from '../../services/api'


const COMPONENTES = [
  {
    id: 'banda',
    titulo: 'Banda cortada y empalme',
    descripcion: 'Cinta transportadora principal',
    imagen: '/images/banda.png',
    obligatorio: true,
  },
  {
    id: 'perfil-longitudinal',
    titulo: 'Perfil longitudinal',
    descripcion: 'Perfiles verticales guía para la cinta',
    imagen: '/images/perfil-longitudinal.png',
    obligatorio: false,
  },
  {
    id: 'perfil-transversal',
    titulo: 'Perfil transversal',
    descripcion: 'Perfiles horizontales guía para la cinta',
    imagen: '/images/perfil-transversal.png',
    obligatorio: false,
  },
  {
    id: 'runer',
    titulo: 'Runer',
    descripcion: 'Rodillos de soporte',
    imagen: '/images/runer.png',
    obligatorio: false,
  },
  {
    id: 'perforaciones',
    titulo: 'Perforaciones',
    descripcion: 'Perforaciones personalizadas',
    imagen: '/images/perforaciones.png',
    obligatorio: false,
  },
  {
    id: 'ondas',
    titulo: 'Ondas',
    descripcion: 'Perfiles ondulados',
    imagen: '/images/ondas.png',
    obligatorio: false,
  },
]

const COMPONENTES_VALOR_3 = ['banda', 'perfil-longitudinal']

// Componente para el nombre del cliente

function AutocompleteCliente({ cliente, onSeleccionar, bloqueado, onDesbloquear }) {

  const [clientes, setClientes] = useState([])
  const [errorClientes, setErrorClientes] = useState('')
  const [texto, setTexto] = useState("")
  const [sugerencias, setSugerencias] = useState([])
  const [abierto, setAbierto] = useState(false)

  const ref = useRef(null)

  useEffect(() => {
    getClientes()
      .then(data => {
        setClientes(data)
        setErrorClientes('')
      })
      .catch(err => {
        console.error('Error cargando clientes:', err)
        setErrorClientes(err.message)
      })
  }, [])

  useEffect(() => {
    function handleClickFuera(e) {
      if (ref.current && !ref.current.contains(e.target)) {
        setAbierto(false)
      }
    }

    document.addEventListener("mousedown", handleClickFuera)

    return () =>
      document.removeEventListener("mousedown", handleClickFuera)

  }, [])

  useEffect(() => {
    if (bloqueado) {
      setTexto(`— Cliente guardado: ${cliente.nombre} —`);
    } else if (cliente) {
      setTexto(cliente.nombre)
    } else {
      setTexto("")
    }
  }, [cliente, bloqueado])

  function handleInput(e) {

    const value = e.target.value

    setTexto(value)

    onSeleccionar(null)

    if (!value) {
      setSugerencias([])
      setAbierto(false)
      return
    }

    const filtrados = clientes.filter(c =>
      c.nombre.toLowerCase().includes(value.toLowerCase())
    )

    setSugerencias(filtrados)
    setAbierto(filtrados.length > 0)
  }

  function handleSeleccion(cliente) {

    setTexto(cliente.nombre)

    onSeleccionar(cliente)

    setSugerencias([])

    setAbierto(false)
  }

  return (
    <div className="autocomplete-wrapper" ref={ref}>

      <input
        className="form-input"
        type="text"
        placeholder="Nombre del cliente (opcional)"
        value={texto}
        onChange={handleInput}
        onFocus={() => sugerencias.length && setAbierto(true)}
        disabled={bloqueado}
      />

      {errorClientes && <p role="alert" style={{ color: '#b42318', marginTop: '8px' }}>{errorClientes}</p>}

      {bloqueado && (
        <button
          type="button"
          className="btn-cambiar-cliente"
          onClick={onDesbloquear}
        >
          Cambiar cliente
        </button>
      )}

      {abierto && (

        <ul className="autocomplete-lista">

          {sugerencias.map(cliente => (

            <li
              key={cliente.id}
              className="autocomplete-item"
              onMouseDown={() => handleSeleccion(cliente)}
            >
              {cliente.nombre}
            </li>

          ))}

        </ul>

      )}

    </div>
  )
}

function BandaView() {

  const navigate = useNavigate()
  const { state } = useLocation()

  const [cliente, setCliente] = useState(state?.cliente ?? null)
  const [clienteBloqueado, setClienteBloqueado] = useState(false)
  const [trabajo, setTrabajo] = useState(3)

  const [seleccion, setSeleccion] = useState(
    state?.seleccion ?? COMPONENTES
      .filter(c => c.obligatorio)
      .map(c => c.id)
  )

  useEffect(() => {
    getClienteCarrito()
      .then(data => {
        if (data.cliente) {
          setCliente(data.cliente)
          setClienteBloqueado(true)
        }
      })
      .catch(err => console.error('Error cargando cliente del carrito:', err))
  }, [])

  useEffect(() => {
    const hayComponenteDeValor4 = seleccion.some(
      id => !COMPONENTES_VALOR_3.includes(id)
    )

    setTrabajo(hayComponenteDeValor4 ? 4 : 3)
  }, [seleccion])

  async function handleDesbloquearCliente() {

    if (!window.confirm(`¿Desea cambiar de cliente? Esta acción eliminará las líneas que se encuentran actualmente configuradas en el carrito para el cliente ${cliente?.nombre}`)) {
      return
    }

    try {

      await vaciarCarrito()
      await vaciarClienteCarrito()
      setCliente(null)
      setClienteBloqueado(false)
    } catch (err) {
      console.error('Error al cambiar cliente:', err)
    }
  }

  function handleToggle(id) {
    setSeleccion(prev =>
      prev.includes(id)
        ? prev.filter(s => s !== id)   
        : [...prev, id]                 
    )
  }

  function handleContinuar() {
  console.log('Continuar con la configuración. Selección:', seleccion, 'Cliente:', cliente, 'Trabajo:', trabajo)
  navigate('/banda/configurar/banda', { 
    state: {
      banda: state?.banda,
      perfilL: seleccion.includes('perfil-longitudinal') ? state?.perfilL : undefined,
      perfilT: seleccion.includes('perfil-transversal') ? state?.perfilT : undefined,
      runer: seleccion.includes('runer') ? state?.runer : undefined,
      perforaciones: seleccion.includes('perforaciones') ? state?.perforaciones : undefined,
      onda: seleccion.includes('ondas') ? state?.onda : undefined,
      seleccion,
      cliente,
      trabajo
    } 
  })
}

  return (
    <div className="banda-view">
      <h2 className="content-title">Panel de Configuración</h2>
      <p className="content-subtitle">Cálculo del presupuesto</p>

      <div className="selector-card">
        <p className="selector-label">Introduzca el nombre del cliente</p>
        <AutocompleteCliente cliente={cliente} onSeleccionar={setCliente} bloqueado={clienteBloqueado} onDesbloquear={handleDesbloquearCliente} />
      </div>

      <div className="selector-card">
        <p className="selector-label">Seleccione los componentes del pedido</p>

        <div className="componentes-lista">
          {COMPONENTES.map(comp => {
            const seleccionado = seleccion.includes(comp.id)
            return (
              <div
                key={comp.id}
                className={`componente-item ${seleccionado ? 'seleccionado' : ''}`}
                onClick={() => !comp.obligatorio && handleToggle(comp.id)}
              >
                <div className="componente-header">
                  <input
                    type="checkbox"
                    checked={seleccionado}
                    disabled={comp.obligatorio}
                    onChange={() => !comp.obligatorio && handleToggle(comp.id)}
                    className="componente-checkbox"
                  />
                  <div>
                    <h3 className="componente-titulo">{comp.titulo}</h3>
                    <p className="componente-descripcion">{comp.descripcion}</p>
                  </div>
                </div>
                <img
                  src={comp.imagen}
                  alt={comp.titulo}
                  className="componente-imagen"
                />
              </div>
            )
          })}
        </div>
      </div>

      <div className="banda-footer">
        <button
          className="btn-continuar"
          onClick={handleContinuar}
        >
          Continuar con la configuración
        </button>
      </div>
    </div>
  )
}

export default BandaView