const BASE_URL = "/api"

export async function getBandas() {
  const res = await fetch(`${BASE_URL}/configuracion/bandas`)
  return res.json()
}

export async function getSubtiposEmpalme(tipo) {
  const res = await fetch(`${BASE_URL}/configuracion/empalmes/${tipo}/subtipos`)
  return res.json()
}

export async function getPrecioEmpalme(tipo, subtipo, ancho) {
  const res = await fetch(`${BASE_URL}/configuracion/empalmes/${tipo}/${subtipo}/precio?ancho=${ancho}`)
  return res.json()
}

export async function getPerfilesLongitudinales() {
  const res = await fetch(`${BASE_URL}/configuracion/perfiles/longitudinales`)
  return res.json()
}

export async function getPerfilesTransversales() {
  const res = await fetch(`${BASE_URL}/configuracion/perfiles/transversales`)
  return res.json()
}

export async function getPerfilesTransversalesTresbolillo() {
  const res = await fetch(`${BASE_URL}/configuracion/perfiles/transversales/tresbolillo`)
  return res.json()
}

export async function getRuners() {
  const res = await fetch(`${BASE_URL}/configuracion/runers`)
  return res.json()
}

export async function getOndas() {
    const res = await fetch(`${BASE_URL}/configuracion/ondas`)
    return res.json()
}


export async function calcularPedido(datos) {
  let res

  try {
    res = await fetch(`${BASE_URL}/configuracion/calcular`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(datos)
    })
  } catch {
    throw new Error('No se pudo conectar con el backend')
  }

  const data = await res.json()

  if (!res.ok) {
    throw new Error(data.detail || 'Error al calcular el pedido')
  }

  return data
}

// Funciones de pedidos

export async function guardarPedido(resultado, stateFrontend) {
  const res = await fetch(`${BASE_URL}/pedidos`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ resultado, state_frontend: stateFrontend })
  })
  if (!res.ok) {
    throw new Error(`Error al confirmar el envío (HTTP ${res.status})`)
  }
  return res.json()
}

export async function getPedidos() {
  const res = await fetch(`${BASE_URL}/pedidos`)
  return res.json()
}

export async function getDetallePedido(id) {
  const res = await fetch(`${BASE_URL}/pedidos/${id}`)
  return res.json()
}

export async function actualizarEstadoPedido(id, estado) {
  const res = await fetch(`${BASE_URL}/pedidos/${id}/estado`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ estado })
  })
  return res.json()
}

export async function eliminarPedido(id) {
  const res = await fetch(`${BASE_URL}/pedidos/${id}`, {
    method: 'DELETE'
  })
  return res.json()
}

// Funciones de exportar

export async function getInfoTabla(tabla) {

  const res = await fetch(`${BASE_URL}/exportar/${tabla}/info`)
  return res.json()
}

export async function exportarTabla(tabla) {

  const res = await fetch(`${BASE_URL}/exportar/${tabla}`)
  const blob = await res.blob()
  const fecha = new Date().toISOString().split('T')[0]
  const filename = `tabla_${tabla}_${fecha}.xlsx`

  // descarga en el navegador
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  URL.revokeObjectURL(url)

  return filename
}

// Funciones de clientes

export async function getClientes() {
  let res
  try {
    res = await fetch(`${BASE_URL}/clientes`)
  } catch {
    throw new Error('No se ha podido conectar con el servidor de SPV.')
  }

  const data = await res.json().catch(() => null)
  if (!res.ok) {
    throw new Error(data?.detail || 'No se han podido cargar los clientes.')
  }
  if (!Array.isArray(data)) {
    throw new Error('La respuesta de clientes no tiene el formato esperado.')
  }
  return data
}

// Funciones importar

export async function getTablasImportables() {
  const res = await fetch(`${BASE_URL}/importar/tablas`)
  return res.json()
}

export async function getColumnasTabla(tabla) {
  const res = await fetch(`${BASE_URL}/importar/tablas/${tabla}/columnas`)
  return res.json()
}

export async function parsearArchivo(archivo, separador) {
  const form = new FormData()
  form.append('archivo', archivo)
  form.append('separador', separador)
  const res = await fetch(`${BASE_URL}/importar/parsear`, {
    method: 'POST',
    body: form
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.detail || 'Error al parsear el archivo')
  return data
}

export async function previsualizarImportacion(tabla, encabezados, filas, mapeo) {
  const res = await fetch(`${BASE_URL}/importar/previsualizar`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tabla, encabezados, filas, mapeo })
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.detail || 'Error al previsualizar la importación')
  return data
}

export async function ejecutarImportacion(tabla, encabezados, filas, mapeo, modo) {
  const res = await fetch(`${BASE_URL}/importar/ejecutar`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ tabla, encabezados, filas, mapeo, modo })
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.detail || 'Error al ejecutar la importación')
  return data
}

// Funciones de carrito

function notificarCarritoActualizado() {
  window.dispatchEvent(new Event('carrito:actualizado'))
}

export async function añadirLineaCarrito(resultado, stateFrontend) {
  const res = await fetch(`${BASE_URL}/carrito/lineas`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ resultado, state_frontend: stateFrontend })
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.detail || 'Error al añadir la línea al carrito')
  notificarCarritoActualizado()
  return data
}

export async function getLineasCarrito() {
  const res = await fetch(`${BASE_URL}/carrito/lineas`)
  return res.json()
}

export async function borrarLineaCarrito(id) {
  const res = await fetch(`${BASE_URL}/carrito/lineas/${id}`, {
    method: 'DELETE'
  })
  notificarCarritoActualizado()
  return res.json()
}

export async function vaciarCarrito() {
  const res = await fetch(`${BASE_URL}/carrito/lineas`, {
    method: 'DELETE'
  })
  notificarCarritoActualizado()
  return res.json()
}

// funciones cliente-carrito

// Funciones de cliente del carrito

export async function getClienteCarrito() {
  const res = await fetch(`${BASE_URL}/carrito/cliente`)
  return res.json()
}

export async function guardarClienteCarrito(cliente) {
  const res = await fetch(`${BASE_URL}/carrito/cliente`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ cliente })
  })
  return res.json()
}

export async function vaciarClienteCarrito() {
  const res = await fetch(`${BASE_URL}/carrito/cliente`, {
    method: 'DELETE'
  })
  return res.json()
}


export async function confirmarPedidoCarrito(esPresupuesto) {
  const res = await fetch(`${BASE_URL}/carrito/confirmar`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ esPresupuesto })
  })
  const data = await res.json()
  if (!res.ok) throw new Error(data.detail || 'Error al confirmar el pedido')
  return data
}

export async function consultarDescuentos(ruta, opciones) {
  const respuesta = await fetch(`${BASE_URL}/descuentos/${ruta}`, opciones)
  const datos = await respuesta.json().catch(() => null)
  if (!respuesta.ok || !Array.isArray(datos)) {
    throw new Error(typeof datos?.detail === 'string' ? datos.detail : 'No se pudo completar la operación. Vuelve a intentarlo.')
  }
  return datos
}

export async function consultarRegistro(ruta = '', metodo = 'GET') {
  const respuesta = await fetch(`${BASE_URL}/registro${ruta}`, { method: metodo })
  if (!respuesta.ok) {
    const datos = await respuesta.json().catch(() => null)
    throw new Error(datos?.detail || 'No se pudo completar la operación en el registro.')
  }
  return respuesta.json()
}
