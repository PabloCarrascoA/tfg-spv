import AutocompleteCliente from '../../components/common/AutocompleteCliente'
import { useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { vaciarCarrito } from '../../services/api'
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

function BandaView({ correo }) {

  const navigate = useNavigate()
  const { state } = useLocation()

  const [cliente, setCliente] = useState(state?.cliente ?? null)
  const [clienteBloqueado, setClienteBloqueado] = useState(false)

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

  const trabajo = seleccion.some(id => !COMPONENTES_VALOR_3.includes(id)) ? 4 : 3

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
      autor: correo,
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