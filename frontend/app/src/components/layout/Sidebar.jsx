import { NavLink } from 'react-router-dom'
import { FiHome, FiBarChart2, FiPercent, FiClock, FiUpload, FiDownload, FiPackage} from 'react-icons/fi'



const links = [
  { to: '/',          label: 'Inicio', icon: <FiHome /> },
  { to: '/banda',     label: 'Configurar pedido', icon: <FiPackage /> },
  { to: '/descuentos', label: 'Descuentos', icon: <FiPercent /> },
  { to: '/registro', label: 'Registro', icon: <FiClock /> },
  { to: '/estadisticas', label: 'Estadísticas', icon: <FiBarChart2 /> },
  { to: '/importer',  label: 'Importar datos', icon: <FiDownload /> },
  { to: '/exporter',  label: 'Exportar datos', icon: <FiUpload /> },
]

function Sidebar() {
  return (
    <nav className="sidebar">
      <p className="sidebar-title">Cintas Transportadoras</p>
      <hr className="sidebar-divider" />
      {links.map(link => (
        <NavLink
          key={link.to}
          to={link.to}
          end
          className={({ isActive }) =>
            isActive ? 'nav-item active' : 'nav-item'
          }
        >
          <span className="nav-icon">{link.icon}</span>
          {link.label}
        </NavLink>
      ))}
    </nav>
  )
}

export default Sidebar