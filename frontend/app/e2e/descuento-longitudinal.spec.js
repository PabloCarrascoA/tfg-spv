import { test, expect } from '@playwright/test'

async function seleccionar(page, placeholder, texto) {
  const campo = page.getByPlaceholder(placeholder)
  const opcion = page.getByRole('listitem').filter({ hasText: texto })
  // El catálogo puede terminar de cargar después de la primera pulsación.
  await expect(async () => {
    await campo.clear()
    await campo.fill(texto)
    await expect(opcion).toBeVisible({ timeout: 500 })
  }).toPass({ timeout: 5000 })
  await opcion.click()
}

test.beforeEach(async ({ request, page }) => {
  const reinicio = await request.post('/api/e2e/reiniciar')
  expect(reinicio.status()).toBe(204)
  await page.goto('/')
  await page.getByLabel('Correo electrónico').fill('empleado@example.com')
  await page.getByLabel('Contraseña').fill('prueba')
  await page.getByRole('button', { name: 'Acceder' }).click()
  await expect(page.getByRole('button', { name: 'empleado@example.com' })).toBeVisible()
})

test('perfiles longitudinales con descuento del 15 %', async ({ page }) => {
  await test.step('Crear el descuento del 15 % para K-10 LISO', async () => {
    await page.goto('/descuentos')
    await seleccionar(page, /Buscar cliente/i, 'Cliente E2E')
    await page.getByRole('button', { name: 'Añadir nuevo descuento' }).click()
    await page.getByRole('combobox', { name: 'Sección' }).selectOption('perfiles_longitudinales')
    await page.getByRole('combobox', { name: 'Aplicar a' }).selectOption('familia')
    await page.getByRole('combobox', { name: 'Familia' }).selectOption('K-10 LISO')
    await page.getByLabel('Descuento (%)').fill('15')
    await page.getByRole('button', { name: 'Guardar descuento' }).click()
    await expect(page.getByRole('row').filter({ hasText: 'K-10 LISO' })).toContainText('15 %')
  })

  await comprobarPedido(page, { material: 34, perfiles: 69, total: 119 })
})

test('perfiles longitudinales sin descuento', async ({ page }) => {
  await page.goto('/')
  await comprobarPedido(page, { material: 40, perfiles: 75, total: 125 })
})

function comprobarPrecio(concepto, esperado, obtenido) {
  const mensaje = `${concepto} — Se esperaba ${esperado} € y la prueba ha obtenido ${obtenido} €.`
  console.log(mensaje)
  expect.soft(obtenido, mensaje).toBe(esperado)
}

async function comprobarPedido(page, esperado) {
  console.log(test.info().title)
  await test.step('Configurar una banda abierta de 1 × 5 m para el mismo cliente', async () => {
    await page.getByRole('navigation').getByRole('link', { name: 'Configurar pedido' }).click()
    await seleccionar(page, /Nombre del cliente/i, 'Cliente E2E')
    await page.getByRole('heading', { name: 'Perfil longitudinal' }).click()
    await page.getByRole('button', { name: /Continuar con la configuración/ }).click()
    await seleccionar(page, /código o descripción/, '40009')
    await page.getByRole('spinbutton').nth(0).fill('1000')
    await page.getByRole('spinbutton').nth(1).fill('5000')
    await page.getByRole('combobox').selectOption('banda-abierta')
    await page.getByRole('button', { name: /Siguiente/ }).click()
  })

  await test.step('Configurar dos perfiles y verificar el cálculo del servidor', async () => {
    await page.getByLabel('Perfil longitudinal en cobertura superior').check()
    await seleccionar(page, /código o tipo de perfil/, 'K-10 LISO')
    await page.getByRole('button', { name: '+', exact: true }).click()
    await page.getByRole('combobox').nth(0).selectOption('BLANCO')
    await page.getByRole('combobox').nth(1).selectOption({ label: 'Perfiles a los extremos' })
    const calculo = page.waitForResponse('**/api/configuracion/calcular')
    await page.getByRole('button', { name: /Siguiente/ }).click()
    const respuesta = await calculo
    expect(respuesta.ok(), await respuesta.text()).toBeTruthy()
    const resultado = await respuesta.json()
    expect(resultado.cliente).toMatchObject({ id: '910', cod: '73' })
    comprobarPrecio('Banda', 50, resultado.banda.precio)
    comprobarPrecio('Empalme', 0, resultado.banda.precio_empalme)
    comprobarPrecio('Material de perfiles', esperado.material, resultado.perfilL.precio_material)
    // Dos perfiles de 5 m a 1 €/m, sin descuento de soldadura.
    comprobarPrecio('Soldadura', 10, resultado.perfilL.precio_soldadura)
    comprobarPrecio('Perfiles con preparación', esperado.perfiles, resultado.perfilL.precio_final)
    comprobarPrecio('Total calculado', esperado.total, resultado.precio_total)
    await expect.soft(page.getByText(`Precio perfil superior: ${esperado.perfiles} €`)).toBeVisible()
    await expect.soft(page.locator('.resumen-precio-total strong')).toHaveText(`${esperado.total} €`)
  })

  await test.step('Confirmar la línea y comprobar el carrito tras recargar', async () => {
    await page.getByRole('button', { name: /Confirmar/ }).click()
    await page.getByRole('button', { name: 'Añadir línea' }).click()
    await expect(page).toHaveURL(/\/banda$/)
    await page.locator('header a[href="/carrito"]').click()
    await expect(page).toHaveURL(/\/carrito$/)
    await page.reload()
    await expect(page.locator('.carrito-cliente')).toContainText('Cliente E2E')
    const precio = page.locator('.carrito-linea-precio')
    await expect(precio).toHaveCount(1)
    const texto = await precio.innerText()
    expect(texto).toMatch(/^€\s*\d+([.,]\d+)?$/)
    comprobarPrecio('Total del carrito', esperado.total, Number(texto.slice(1).replace(',', '.')))
  })
}
