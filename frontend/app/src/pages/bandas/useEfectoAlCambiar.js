import { useEffect, useRef } from 'react'

// Los campos dependientes solo se reinician al cambiar una opción del formulario.
export function useEfectoAlCambiar(efecto, valores) {
  const anteriores = useRef(valores)
  useEffect(() => {
    const cambio = valores.some((valor, indice) => !Object.is(valor, anteriores.current[indice]))
    anteriores.current = valores
    if (cambio) efecto()
  })
}
