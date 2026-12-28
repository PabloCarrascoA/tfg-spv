TFG de Pablo Carrasco Pérez sobre la automatización de la gestión de los pedidos en un entorno industrial centrado en cintas transportadoras

## Acceso de empleados

SPV utiliza el login de Isbue de la instalación configurada. Cualquier cuenta válida de
esa instalación puede acceder. La primera identificación crea un usuario local con
rol `usuario`. Todas las secciones tienen los mismos permisos por ahora. El campo
`usuarios.activo` permite deshabilitar el acceso local. El carrito pertenece al
usuario y se conserva entre sesiones. Registro es común y muestra el autor del envío.

Configura el entorno del backend según `backend/app/credentials.env.example`.
Se necesitan la URL HTTPS de Isbue, el código de instalación y la clave de API.
Las antiguas variables ISBUE_USERNAME e ISBUE_PASSWORD ya no se usan y se pueden
retirar del entorno. Instala las dependencias de requirements.txt (incluida cryptography)
o reconstruye la imagen del backend. Publica el frontend y /api bajo el mismo origen
con HTTPS. Mantén SPV_COOKIE_SECURE=true en producción. Para desarrollo HTTP en
un navegador que rechace la cookie en localhost, puede usarse false solo en local.

Al arrancar, FastAPI amplía SQLite automáticamente. Los carritos previos quedan
sin propietario y fuera de la vista. Los envíos antiguos conservan su historial
sin autor. Guarda una copia de la base antes de actualizar un servidor y evita
ejecutar simultáneamente versiones anteriores que accedan al carrito global.

La cookie de sesión es HttpOnly y SameSite=Strict. La base guarda un hash del
identificador y el token de Isbue cifrado. La contraseña se utiliza solo al entrar.
Se pide iniciar sesión de nuevo al caducar el token, al recibir un 401 de Isbue
o al alcanzar 9 h 50 min. Si ocurre durante un envío, revisa Registro antes de
repetirlo para evitar duplicados. Cerrar sesión revoca la sesión local de SPV.

Las pruebas de Playwright se ejecutan con npm run test:e2e desde frontend/app.
Crean una base temporal y simulan Isbue, sin realizar pedidos reales.
