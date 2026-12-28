import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { añadirLineaCarrito, guardarClienteCarrito } from '../../../services/api'

export function useAñadirLineaAlCarrito(resultado, state) {
  const navigate = useNavigate()
  const [guardando, setGuardando] = useState(false)
  const [modalAbierto, setModalAbierto] = useState(false)

  function abrirModal() {
    setModalAbierto(true)
  }

  function cerrarModal() {
    setModalAbierto(false)
  }

  async function handleAñadirLinea() {
    cerrarModal()
    setGuardando(true)

    try {
      if (state.cliente) {
        await guardarClienteCarrito(state.cliente)
      }
      await añadirLineaCarrito(resultado, state)
      navigate('/banda', { state: { cliente: state.cliente, autor: state.autor } })
    } catch (err) {
      console.error('Error añadiendo línea al carrito:', err)
      setGuardando(false)
    }
  }

  return { modalAbierto, guardando, abrirModal, cerrarModal, handleAñadirLinea }
}
