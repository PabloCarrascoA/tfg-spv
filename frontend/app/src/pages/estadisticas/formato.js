export const moneda = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' })
export const euros = centimos => moneda.format(centimos / 100)
export const porcentaje = (valor, total) => total
  ? (valor * 100 / total).toLocaleString('es-ES', { maximumFractionDigits: 2 }) + ' %'
  : '—'
