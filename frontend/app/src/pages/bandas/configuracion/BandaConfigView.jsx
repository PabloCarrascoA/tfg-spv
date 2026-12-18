import { useState, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { anteriorRuta, siguienteRuta, infoPaso } from '../BandaWizard'
import { getBandas, getSubtiposEmpalme, getPrecioEmpalme } from '../../../services/api'
import AutocompleteSelect from '../../../components/common/AutocompleteSelect'

const TIPOS_EMPALME = [
  { value: 'banda-abierta',       label: 'Banda abierta'       },
  { value: 'banda-sin-fin',       label: 'Banda sin fin'       },
  { value: 'extremos-preparados', label: 'Extremos preparados' },
  { value: 'emp-mec-galvan',      label: 'Emp. Mec. Galvan.'   },
  { value: 'emp-mec-inox',        label: 'Emp. Mec. Inox.'     },
  { value: 'emp-mec-plastico',    label: 'Emp. Mec. Plástico'  },
]

const ACABADO_POR_EMPALME = {
  'banda-abierta':       1,
  'banda-sin-fin':       2,
  'extremos-preparados': 3,
  'emp-mec-galvan':      4,
  'emp-mec-inox':        5,
  'emp-mec-plastico':    6,
  'grapas':              7,
}

const LABELS_SUBTIPO = {
  'sin-fin-z':                  'Banda sin fin Z',
  'sin-fin-solapada':           'Banda sin fin solapada',
  'sin-fin-doble':              'Banda sin fin doble Z',
  'sin-fin-biselado':           'Banda sin fin biselado',

  'extremos-preparados-z':      'Banda extremos preparados Z',
  'extremos-preparados-solapada': 'Banda extremos preparados solapada',
  'extremos-preparados-biselado': 'Banda extremos preparados biselado',
  'extremos-preparados-doble': 'Banda extremos preparados doble Z'

}

function calcularAnchoAjustado(valor) {
  const num = parseFloat(valor)

  if (!valor || isNaN(num)) return null

  return (num % 50 !== 0)
    ? (Math.trunc(num / 50) + 1) * 50
    : num
}

function BandaConfigView() {
  const { state } = useLocation()
  const guardado = state.banda ?? {}
  const navigate = useNavigate()
  const { actual, total } = infoPaso(state.seleccion, 'banda')

  // --- estado del formulario ---
  const [cantidad, setCantidad]               = useState(guardado.cantidad ?? 1)
  const [ancho, setAncho]                     = useState(guardado.ancho ?? '')
  const [longitud, setLongitud]               = useState(guardado.longitud ?? '')
  const [codigoBanda, setCodigoBanda]         = useState('')
  const [tipoEmpalme, setTipoEmpalme]         = useState(guardado.tipoEmpalme ?? '')
  const [subtipoEmpalme, setSubtipoEmpalme]   = useState(guardado.subtipoEmpalme ?? '')
  const [precioEmpalme, setPrecioEmpalme]     = useState(guardado.precioEmpalme ?? null)
  const [comentarios, setComentarios]         = useState(guardado.comentarios ?? '')

  const [color, setColor] = useState(guardado.color ?? '')

  // --- datos de la API ---
  const [banda, setBanda] = useState(guardado.banda ?? null)
  const [bandas, setBandas] = useState([])

  const [subtipos, setSubtipos] = useState([])

  const anchoAjustado = calcularAnchoAjustado(ancho)

  function handleBandaChange(e) {

    const id = e.target.value

    const bandaSeleccionada = bandas.find(
      banda => String(banda.id) === String(id)
    )

    setBanda(bandaSeleccionada ?? null)

  }

  // --- cargar bandas al montar ---
  useEffect(() => {
    getBandas()
      .then(data => setBandas(data))
      .catch(err => console.error('Error cargando bandas:', err))
  }, [])

  // --- cargar subtipos cuando cambia el tipo de empalme ---
  useEffect(() => {
    if (!tipoEmpalme) return

    setSubtipos([])

    if (tipoEmpalme === 'banda-abierta') {
      setPrecioEmpalme(0)  // único tipo con precio fijo
      return
    }

    getSubtiposEmpalme(tipoEmpalme)
      .then(data => setSubtipos(data))
      .catch(err => console.error('Error cargando subtipos:', err))

  }, [tipoEmpalme])

  console.log(subtipos)

  // --- buscar precio cuando cambia subtipo o ancho ---
  useEffect(() => {
    if (!subtipoEmpalme || !anchoAjustado) return

    getPrecioEmpalme(tipoEmpalme, subtipoEmpalme, parseFloat(anchoAjustado))
      .then(data => setPrecioEmpalme(data.precio))
      .catch(err => console.error('Error cargando precio empalme:', err))

  }, [subtipoEmpalme, anchoAjustado])

  const acabado = ACABADO_POR_EMPALME[tipoEmpalme] ?? null

  const estadoPaso = {
    ...state,
    banda: {
      banda,
      cantidad,
      ancho,
      anchoAjustado,
      longitud,
      tipoEmpalme,
      subtipoEmpalme,
      acabado,
      precioEmpalme,
      color,
      comentarios,
    },
  }

  function handleSiguiente() {

    console.log('banda:', banda, 'acabado:', acabado, "tipo artículo:", banda?.tipo)

    if (!ancho || !longitud) {
      return alert('Introduce el ancho y la longitud de la banda antes de continuar')
    }

    if (!banda) {
      return alert('Selecciona una banda antes de continuar')
    }

    const ruta = siguienteRuta(state.seleccion, 'banda')
    navigate(ruta, { state: estadoPaso })
  }

  function handleAtras() {
    navigate(anteriorRuta(state.seleccion, 'banda'), { state: estadoPaso })
  }

  return (
    <div className="config-view">
      <div className="config-row">
        <div className="config-form-panel">
          <h2 className="content-title">Panel de Configuración</h2>
          <p className="content-subtitle">Paso {actual} de {total}</p>
          <p className="config-step-label">1. Banda cortada y empalme</p>

          <div className="config-form">

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Código de banda</label>
                <AutocompleteSelect
                  opciones={bandas}
                  valorSeleccionado={banda}
                  onSeleccionar={setBanda}
                  getLabel={b => `${b.codigo_barras} - ${b.descripcion}`}
                  getKey={b => b.id}
                  placeholder="Busqueda por código o descripción..."
                />
              </div>

              <div className="form-group">
                <label className="form-label">Cantidad de bandas</label>
                <div className="counter">
                  <button className="counter-btn" onClick={() => setCantidad(c => Math.max(1, c - 1))}>−</button>
                  <span className="counter-value">{cantidad}</span>
                  <button className="counter-btn" onClick={() => setCantidad(c => c + 1)}>+</button>
                </div>
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Ancho (mm)</label>
                <input type="number" className="form-input" placeholder="0"
                  value={ancho} onChange={e => setAncho(e.target.value)} />
              </div>
              <div className="form-group">
                <label className="form-label">Longitud (mm)</label>
                <input type="number" className="form-input" placeholder="0"
                  value={longitud} onChange={e => setLongitud(e.target.value)} />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Tipo de empalme</label>
              <select
                className="form-select"
                value={tipoEmpalme}
                onChange={e => {
                  setTipoEmpalme(e.target.value)
                  setSubtipoEmpalme('')
                  setPrecioEmpalme(null)
                }}
              >
                <option value="">- Seleccione un tipo -</option>
                {TIPOS_EMPALME.map(tipo => (
                  <option key={tipo.value} value={tipo.value}>{tipo.label}</option>
                ))}
              </select>
            </div>

            {/* subtipo — oculto si es banda abierta */}

            {tipoEmpalme && tipoEmpalme !== 'banda-abierta' && (
              <div className="form-group">
                <label className="form-label">Subtipo de empalme</label>
                <select
                  className="form-select"
                  value={subtipoEmpalme}
                  onChange={e => setSubtipoEmpalme(e.target.value)}
                  disabled={subtipos.length === 0}
                >
                  <option value="">- Seleccione un subtipo -</option>
                  {subtipos.map(s => (
                    <option key={s.subtipo} value={s.subtipo}>{LABELS_SUBTIPO[s.subtipo] ?? s.subtipo}</option>
                  ))}
                </select>
              </div>
            )}

            {/* precio calculado automáticamente */}

            {precioEmpalme !== null && precioEmpalme !== undefined && (
              <p style={{ fontSize: 13, color: '#4a6f8a', fontWeight: 500 }}>
                Precio empalme: {precioEmpalme} €
              </p>
            )}

            {console.log('ancho:', ancho, 'precioEmpalme:', precioEmpalme)}

            {precioEmpalme === undefined && (
            <p style={{ fontSize: 13, color: '#e57373' }}>
                El ancho introducido no es compatible
              </p>
            )}

            {/* aviso si falta ancho para calcular precio */}
            {subtipoEmpalme && !ancho && (
              <p style={{ fontSize: 13, color: '#e57373' }}>
                Introduce el ancho de la banda para calcular el precio del empalme
              </p>
            )}

            <div className="form-group">
              <label className="form-label">Comentarios</label>
              <textarea className="form-textarea" placeholder="Comentarios" rows={3}
                value={comentarios} onChange={e => setComentarios(e.target.value)} />
            </div>

          </div>

          <div className="config-footer">
            <button className="btn-atras" onClick={handleAtras}>‹ Atrás</button>
            <button className="btn-continuar" onClick={handleSiguiente}>Siguiente ›</button>
          </div>
        </div>

        <div className="config-side-panel">
          <div className="config-side-img-wrapper">
            <img src="/images/sketch-banda.svg" alt="Esquema de banda" className="config-side-img" />
            <span className="config-banda-label config-banda-ancho">
              {ancho || '—'} mm
            </span>
            <span className="config-banda-label config-banda-longitud">
              {longitud || '—'} mm
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}

export default BandaConfigView
