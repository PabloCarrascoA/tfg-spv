import { useState } from 'react'
import { identificar } from '../../services/sesion'
import './login.css'

export default function LoginView({ alAcceder, aviso }) {
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function acceder(evento) {
    evento.preventDefault()
    const formulario = evento.currentTarget
    const datos = new FormData(formulario)
    setEnviando(true)
    setError('')
    try {
      const sesion = await identificar({ correo: datos.get('correo'), password: datos.get('password') })
      alAcceder(sesion)
    } catch (e) {
      formulario.elements.password.value = ''
      setError(e instanceof TypeError ? 'No se pudo conectar con el servidor.' : e.message)
      setEnviando(false)
    }
  }

  return (
    <main className="acceso">
      <form className="acceso-tarjeta" onSubmit={acceder}>
        <img src="/images/logoSPV.png" alt="Sucesor de Pérez Verdú" />
        <h1>Iniciar sesión</h1>
        <p>Accede con tu cuenta de Isbue.</p>
        {aviso && <p role="status">{aviso}</p>}
        <label>Correo electrónico
          <input required type="email" name="correo" autoComplete="username" maxLength={254} />
        </label>
        <label>Contraseña
          <input required type="password" name="password" autoComplete="current-password" />
        </label>
        {error && <p role="alert">{error}</p>}
        <button disabled={enviando}>{enviando ? 'Verificando…' : 'Acceder'}</button>
      </form>
    </main>
  )
}
