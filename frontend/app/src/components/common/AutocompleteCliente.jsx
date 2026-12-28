import { useState, useEffect, useRef } from 'react'
import { getClientes } from '../../services/api'

// Componente para el nombre del cliente

export default function AutocompleteCliente({
  cliente, onSeleccionar, onClientes, opciones, bloqueado, onDesbloquear, placeholder = 'Nombre del cliente (opcional)'
}) {

  const [clientes, setClientes] = useState([])
  const [errorClientes, setErrorClientes] = useState('')
  const [texto, setTexto] = useState("")
  const [sugerencias, setSugerencias] = useState([])
  const [abierto, setAbierto] = useState(false)

  const ref = useRef(null)

  useEffect(() => {
    if (opciones) return
    getClientes()
      .then(data => {
        setClientes(data)
        onClientes?.(data)
        setErrorClientes('')
      })
      .catch(err => {
        console.error('Error cargando clientes:', err)
        setErrorClientes(err.message)
      })
  }, [onClientes, opciones])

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

  const nombreVisible = bloqueado
    ? `— Cliente guardado: ${cliente.nombre} —`
    : cliente?.nombre ?? texto

  function handleInput(e) {

    const value = e.target.value

    setTexto(value)

    onSeleccionar(null)

    if (!value) {
      setSugerencias([])
      setAbierto(false)
      return
    }

    const filtrados = (opciones ?? clientes).filter(c =>
      c.nombre.toLowerCase().includes(value.toLowerCase())
    )

    setSugerencias(filtrados)
    setAbierto(filtrados.length > 0)
  }

  function handleSeleccion(cliente) {

    setTexto('')

    onSeleccionar(cliente)

    setSugerencias([])

    setAbierto(false)
  }

  return (
    <div className="autocomplete-wrapper" ref={ref}>

      <input
        className="form-input"
        type="text"
        placeholder={placeholder}
        value={nombreVisible}
        onChange={handleInput}
        onFocus={() => sugerencias.length && setAbierto(true)}
        disabled={bloqueado}
      />

      {errorClientes && <p role="alert" style={{ color: '#b42318', marginTop: '8px' }}>{errorClientes}</p>}

      {bloqueado && (
        <button
          type="button"
          className="btn-cambiar-cliente"
          onClick={() => {
            setTexto('')
            onDesbloquear()
          }}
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
