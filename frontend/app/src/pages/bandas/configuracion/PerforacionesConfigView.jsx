import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { anteriorRuta, siguienteRuta, infoPaso } from '../BandaWizard'

const TIPOS_MALLA = [
  { value: 'uniforme',   label: 'Uniforme'   },
  { value: 'dispersado', label: 'Dispersado' },
]

function PerforacionesConfigView() {
  const { state } = useLocation()
  const guardado = state.perforaciones ?? {}
  const navigate = useNavigate()

  const { actual, total } = infoPaso(state.seleccion, 'perforaciones')

  const [agujerosPorFila, setAgujerosPorFila] = useState(guardado.agujerosPorFila ?? 1)
  const [filas, setFilas]                     = useState(guardado.filas ?? 1)
  const [diametro, setDiametro]               = useState(guardado.diametro ?? '')
  const [tipoMalla, setTipoMalla]             = useState(guardado.tipoMalla ?? '')
  const [distanciaPaso, setDistanciaPaso]     = useState(guardado.distanciaPaso ?? '')
  const [comentarios, setComentarios]         = useState(guardado.comentarios ?? '')

  const estadoPaso = {
    ...state,
    perforaciones: {
      agujerosPorFila,
      filas,
      diametro,
      tipoMalla,
      distanciaPaso,
      comentarios
    },
  }

  function handleSiguiente() {
    const ruta = siguienteRuta(state.seleccion, 'perforaciones')
    navigate(ruta, { state: estadoPaso })
  }

  function handleAtras() {
    navigate(anteriorRuta(state.seleccion, 'perforaciones'), { state: estadoPaso })
  }

  return (
    <div className="config-view">
      <div className="config-row">
        <div className="config-form-panel">
          <h2 className="content-title">Panel de Configuración</h2>
          <p className="content-subtitle">Paso {actual} de {total}</p>
          <p className="config-step-label">5. Perforaciones</p>

          <div className="config-form">

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Agujeros por fila</label>
                <div className="counter">
                  <button className="counter-btn" onClick={() => setAgujerosPorFila(c => Math.max(1, c - 1))}>−</button>
                  <span className="counter-value">{agujerosPorFila}</span>
                  <button className="counter-btn" onClick={() => setAgujerosPorFila(c => c + 1)}>+</button>
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Filas de agujeros</label>
                <div className="counter">
                  <button className="counter-btn" onClick={() => setFilas(c => Math.max(1, c - 1))}>−</button>
                  <span className="counter-value">{filas}</span>
                  <button className="counter-btn" onClick={() => setFilas(c => c + 1)}>+</button>
                </div>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Diámetro de los agujeros (mm)</label>
              <input
                type="number"
                className="form-input"
                placeholder="0"
                value={diametro}
                onChange={e => setDiametro(e.target.value)}
              />
            </div>

            {(diametro > 30 || diametro < 4) && (
            <p style={{ fontSize: 13, color: '#e57373' }}>
              Los diámetros inferiores a 4 mm y superiores a 30 mm son imposibles 
            </p>
            )}

            {diametro % 2 != 0 && (
            <p style={{ fontSize: 13, color: '#e57373' }}>
              El diámetro de las perforaciones debe ser par 
            </p>
            )}

            <div className="form-group">
              <label className="form-label">Tipo de malla</label>
              <select
                className="form-select"
                value={tipoMalla}
                onChange={e => {
                  setTipoMalla(e.target.value)
                  setDistanciaPaso('') // limpia al cambiar tipo
                }}
              >
                <option value="">- Seleccione un tipo -</option>
                {TIPOS_MALLA.map(tipo => (
                  <option key={tipo.value} value={tipo.value}>{tipo.label}</option>
                ))}
              </select>
            </div>

            {/* solo visible si uniforme */}
            {tipoMalla === 'uniforme' && (
              <div className="form-group">
                <label className="form-label">Distancia de paso entre filas (mm)</label>
                <input
                  type="number"
                  className="form-input"
                  placeholder="0"
                  value={distanciaPaso}
                  onChange={e => setDistanciaPaso(e.target.value)}
                />
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Comentarios</label>
              <textarea
                className="form-textarea"
                placeholder="Comentarios"
                rows={3}
                value={comentarios}
                onChange={e => setComentarios(e.target.value)}
              />
            </div>

          </div>

          <div className="config-footer">
            <button className="btn-atras" onClick={handleAtras}>‹ Atrás</button>
            <button className="btn-continuar" onClick={handleSiguiente}>Siguiente ›</button>
          </div>
        </div>

        <div className="config-side-panel config-side-panel-perf">
          <div className="config-side-img-wrapper config-perforaciones-wrapper">
            <img src="/images/sketch-perforaciones.svg" alt="Esquema de perforaciones" className="config-side-img" />
            <span className="config-banda-label config-banda-perforaciones">{diametro || "-"} mm
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default PerforacionesConfigView