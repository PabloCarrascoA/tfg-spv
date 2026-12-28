let csrf

export async function identificar(credenciales) {
  const respuesta = await fetch(credenciales ? '/api/auth/login' : '/api/auth/sesion', {
    method: credenciales ? 'POST' : 'GET',
    headers: { 'Content-Type': 'application/json', 'X-SPV': '1' },
    body: JSON.stringify(credenciales),
    cache: 'no-store',
  })
  if (!credenciales && respuesta.status === 401) return null
  const datos = await respuesta.json()
  if (!respuesta.ok) throw new Error(typeof datos.detail === 'string' ? datos.detail : 'No se pudo verificar el acceso.')
  csrf = datos.csrf
  return datos
}

export async function solicitar(url, opciones = {}) {
  const clave = csrf
  const respuesta = await fetch(url, {
    ...opciones,
    headers: { ...opciones.headers, 'X-CSRF': clave },
  })
  if (respuesta.status === 401 || respuesta.status === 403) {
    const datos = await respuesta.json().catch(() => ({}))
    if (clave === csrf) {
      window.dispatchEvent(new CustomEvent('sesion:fin', { detail: datos.detail }))
    }
    throw new Error(datos.detail || 'Vuelve a iniciar sesión.')
  }
  return respuesta
}
