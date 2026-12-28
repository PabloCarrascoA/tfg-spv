import { test, expect } from '@playwright/test'

test('las rutas privadas requieren sesión y el cierre invalida la cookie', async ({ page }) => {
  await page.goto('/registro')
  await expect(page).toHaveURL(/\/login$/)
  expect((await page.request.get('/api/registro')).status()).toBe(401)
  await page.getByLabel('Correo electrónico').fill('ana@example.com')
  await page.getByLabel('Contraseña').fill('incorrecta')
  await page.getByRole('button', { name: 'Acceder' }).click()
  await expect(page.getByRole('alert')).toBeVisible()
  await page.getByLabel('Contraseña').fill('prueba')
  await page.getByRole('button', { name: 'Acceder' }).click()
  const usuario = page.getByRole('button', { name: 'ana@example.com' })
  await expect(usuario).toBeVisible()
  await page.reload()
  await expect(usuario).toBeVisible()
  const cookie = (await page.context().cookies()).find(c => c.name === 'spv_sesion')
  expect(cookie.secure).toBe(true)
  expect(cookie.httpOnly).toBe(true)
  expect(cookie.sameSite).toBe('Strict')
  const otra = await page.context().newPage()
  await otra.goto('/registro')
  await expect(otra.getByRole('button', { name: 'ana@example.com' })).toBeVisible()
  page.once('dialog', dialog => dialog.accept())
  await usuario.click()
  await expect(page).toHaveURL(/\/login$/)
  await expect(otra).toHaveURL(/\/login$/)
  await page.context().addCookies([cookie])
  expect((await page.request.get('/api/registro')).status()).toBe(401)
  await page.goBack()
  await expect(usuario).not.toBeVisible()
})

test('dos empleados tienen carritos independientes y las escrituras exigen CSRF', async ({ playwright, baseURL, request }) => {
  async function acceso(correo) {
    const api = await playwright.request.newContext({ baseURL })
    const login = await api.post('/api/auth/login', {
      headers: { 'X-SPV': '1' }, data: { correo, password: 'prueba' },
    })
    expect(login.ok()).toBeTruthy()
    const { csrf } = await login.json()
    return { api, headers: { 'X-CSRF': csrf } }
  }
  await request.post('/api/e2e/reiniciar')
  const ana = await acceso('ana@example.com')
  const juan = await acceso('juan@example.com')
  const ruta = '/api/carrito/cliente'
  const data = { cliente: { id: 8, nombre: 'Cliente de Ana' } }
  expect((await ana.api.post(ruta, { data })).status()).toBe(403)
  expect((await ana.api.post(ruta, { data, headers: ana.headers })).ok()).toBeTruthy()
  expect(await (await juan.api.get(ruta)).json()).toEqual({ cliente: null })
  await juan.api.delete(ruta, { headers: juan.headers })
  expect(await (await ana.api.get(ruta)).json()).toEqual(data)
  const lineas = '/api/carrito/lineas'
  const linea = {
    resultado: { banda: { articulo: { id: 81 }, cantidad: 1 }, precio_total: 125 },
    state_frontend: { banda: { ancho: 1000, longitud: 5000 } },
  }
  const creada = await ana.api.post(lineas, { headers: ana.headers, data: linea })
  expect(creada.ok()).toBeTruthy()
  const { id } = await creada.json()
  expect(await (await juan.api.get(lineas)).json()).toEqual([])
  expect((await juan.api.delete(lineas + '/' + id, { headers: juan.headers })).status()).toBe(404)
  await juan.api.post(ruta, { data, headers: juan.headers })
  await juan.api.post(lineas, { headers: juan.headers, data: linea })
  const pedido = { state_frontend: { esPresupuesto: false, correo_usuario: 'falso@example.com' } }
  const envio = await ana.api.post('/api/pedidos', { data: pedido, headers: ana.headers })
  expect(await envio.json()).toMatchObject({ estado: 'completado', codigo_documento: 'A01' })
  expect(await (await ana.api.get(lineas)).json()).toEqual([])
  expect(await (await juan.api.get(lineas)).json()).toHaveLength(1)
  const parcial = await juan.api.post('/api/pedidos', { data: pedido, headers: juan.headers })
  expect(parcial.status()).toBe(401)
  expect((await parcial.json()).detail).toContain('Revisa el registro')
  expect((await juan.api.get('/api/auth/sesion')).status()).toBe(401)
  const registro = await (await ana.api.get('/api/registro')).json()
  expect(registro).toEqual(expect.arrayContaining([
    expect.objectContaining({ correo_usuario: 'ana@example.com', cod_pedido: 'A01', estado: 'completado' }),
    expect.objectContaining({ correo_usuario: 'juan@example.com', cod_pedido: 'J01', estado: 'parcial' }),
  ]))
  await ana.api.dispose()
  await juan.api.dispose()
})
