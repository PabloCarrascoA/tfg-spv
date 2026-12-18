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

test('el descuento de familia se aplica al material de los perfiles y llega al carrito', async ({ page }) => {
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

  await test.step('Configurar una banda abierta de 1 × 5 m para el mismo cliente', async () => {
    await page.getByRole('link', { name: 'Configurar pedido' }).click()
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
    // 2 × 5 m × 4 €/m × 0,85 = 34 €. Soldadura 10 € y una preparación de 25 €.
    expect(await respuesta.json()).toMatchObject({
      cliente: { id: '910', cod: '73' },
      banda: { precio: 50, precio_empalme: 0 },
      perfilL: { precio_material: 34, precio_soldadura: 10, precio_final: 69 },
      precio_total: 119,
    })
    await expect(page.getByText('Precio perfil superior: 69 €')).toBeVisible()
    await expect(page.locator('.resumen-precio-total strong')).toHaveText('119 €')
  })

  await test.step('Confirmar la línea y comprobar el carrito tras recargar', async () => {
    await page.getByRole('button', { name: /Confirmar/ }).click()
    await page.getByRole('button', { name: 'Añadir línea' }).click()
    await expect(page).toHaveURL(/\/banda$/)
    await page.locator('header a[href="/carrito"]').click()
    await expect(page).toHaveURL(/\/carrito$/)
    await page.reload()
    await expect(page.locator('.carrito-cliente')).toContainText('Cliente E2E')
    await expect(page.locator('.carrito-linea-precio')).toHaveText(['€ 119'])
  })
})
