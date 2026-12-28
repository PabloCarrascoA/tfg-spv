import Header from './Header'
import Sidebar from './Sidebar'

function Layout({ children, correo, salir }) {
  return (
    <div className="app">
      <Header correo={correo} salir={salir} />
      <div className="app-body">
        <Sidebar />
        <main className="app-content">
          {children}
        </main>
      </div>
    </div>
  )
}

export default Layout