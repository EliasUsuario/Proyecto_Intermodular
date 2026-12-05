# Proyecto Intermodular: GestorMaterial
**Alumno:** Elías Martínez
**Repositorio:** https://github.com/EliasUsuario/Proyecto_Intermodular.git

## 1. Resumen contenido

App móvil para que un operario de taller registre en pocos segundos lo que gasta o se lleva del almacén, escaneando un QR con la cámara del móvil.

- **Consumibles (`CON-xxxx`)** (material "abundante", como cables, conectores, tornillería...): se escanea o se busca la pieza y se suma o resta stock con los botones +1 / -1.
- **Maquinaria (`MAQ-xxxx`):** (material más valioso o escaso, como herramientas, medidores...): cada unidad tiene su propio QR. Se escanea para cogerla y para devolverla. Si vuelve con daños, se reporta una incidencia y pasa a mantenimiento.


## 2. Arquitectura del sistema:

Arquitectura en tres capas desacopladas (la app móvil nunca se conecta directamente a PostgreSQL):
- App móvil: React Native con Expo (cámara para QR o código de barras)
- API: Python con FastAPI o similar.
- Base de datos: PostgreSQL

## 3. Roles

* **Operario:**
  * Inicio de sesión con token JWT (caducidad 24 h) y URL de servidor configurable desde el móvil.
  * Escáner QR con cámara (y entrada manual de respaldo).
  * Ajuste de stock de consumibles (`-1`, `+1`, otra cantidad) con control de stock disponible y avisos de stock bajo.
  * Préstamo y devolución de maquinaria, consulta de **Mis máquinas (n)** y reporte de daños.

* **Administrador** *(hereda todo lo anterior y añade)*:
  * Gestión del catálogo de artículos y altas de unidades de maquinaria vía API (`/docs`).
  * Pantalla **Almacén** con pestañas de Máquinas (filtros por estado y contadores) y Consumibles.
  * Devolución de maquinaria en nombre de otro usuario.
  * Consulta del **Histórico** de movimientos de cada consumible.
  * Pantalla **Incidencias (n)** para revisar y marcar como resueltas las averías (devolviendo la máquina a `disponible`).


## 4. Estructura del repositorio

```text
Proyecto_Intermodular/
├── main.py                      # Punto de entrada de la API FastAPI
├── conexion.py                  # Gestión de conexiones a PostgreSQL (.env)
├── seguridad.py                 # Autenticación JWT (HTTPBearer), bcrypt y roles
├── rutas_conexion.py            # /health, /auth/login y /auth/me
├── rutas_articulos.py           # Categorías y catálogo maestro de artículos
├── rutas_consumibles.py         # Búsqueda QR, movimientos +1/-1 e histórico
├── rutas_maquinas.py            # Altas, búsqueda QR, préstamos y devoluciones
├── rutas_incidencias.py         # Listado y resolución de incidencias (Admin)
├── backend/
│   └── generar_hash.py          # Utilidad para generar hashes bcrypt
├── sql/
│   ├── gestormaterial.sql       # Esquema completo (9 tablas + vista v_stock_bajo)
│   └── datos_prueba.sql         # Datos iniciales de usuarios, material y pruebas
├── test/
│   └── test_concurrencia.py     # Script de pruebas de peticiones simultáneas
├── app/                         # Aplicación móvil React Native + Expo
│   ├── App.js                   # Navegación condicional por rol y sesión
│   ├── app.json                 # Configuración Expo y permisos expo-camera
│   └── src/
│       ├── api.js               # Cliente HTTP fetch con gestión de 401
│       ├── almacen.js           # Persistencia de sesión y URL (AsyncStorage)
│       ├── qr.js                # limpiarCodigo() y clasificación CON-/MAQ-
│       ├── formato.js           # Formateo de estados y fechas
│       ├── config.js / tema.js  # Configuración base y paleta mobile-first
│       ├── Boton.js / Selector.js
│       └── screens/             # 9 pantallas (Login, Home, Escaner, Consumible,
│                                # Historial, Maquina, MisMaquinas, Almacen, Incidencias)
├── Capturas proyecto intermodular/ # Evidencias de BD, Swagger, pruebas y concurrencia
└── README.md
```

## 5. Instalación y ejecución en local

## 5.1 Base de datos (PostgreSQL)
1. Crear en PostgreSQL (p. ej. desde pgAdmin 4) una base de datos llamada `gestormaterial` 
2. Ejecutar `sql/gestormaterial.sql` para crear las tablas, índices y la vista `v_stock_bajo`.
3. Ejecutar `sql/datos_prueba.sql` para cargar los usuarios, artículos, máquinas e incidencias de prueba.

## 5.2 Backend (FastAPI)
Desde la raíz del proyecto:
````
# 1. Crear y activar entorno virtual
python -m venv .venv
.\.venv\Scripts\activate

# 2. Instalar dependencias
pip install fastapi uvicorn psycopg2-binary python-dotenv pydantic PyJWT bcrypt requests

# 3. Crear el archivo .env en la raíz (NO subir a Git)

````

Contenido de ejemplo para .env:
````DB_HOST=localhost
DB_PORT=5432
DB_NAME=gestormaterial
DB_USER=postgres
DB_PASSWORD=tu_contraseña
JWT_SECRET=clave_secreta_larga_y_segura
````
Arrancar la API escuchando en toda la red local (necesario para que el móvil pueda conectar):

```
uvicorn main:app --reload --host 0.0.0.0
```
## 5.3 Aplicación móvil (Expo Go)
En una segunda terminal (con PC y móvil conectados a la misma red Wi-Fi):
````
cd app
npm install
npx expo start
````
- 1- Abre Expo Go en el móvil y escanea el código QR de la terminal.

- 2- En la pantalla de Login, despliega Servidor, introduce http://TU_IP_LOCAL:8000 (obtenida con ipconfig, línea Dirección IPv4) y pulsa Probar conexión hasta ver Conectado.

# 6. Usuarios y códigos de prueba
````
Rol            Email                         Contraseña  

Administrador  admin@gestormaterial.com      admin1234   
Operaria       laura@gestormaterial.com      laura1234   
Operario       pedro@gestormaterial.com      pedro1234
````
Para probar el escáner sin etiquetas impresas, genera códigos QR en texto plano con `CON-0001`, `CON-0003`, `CON-0004`, `MAQ-0001`, `MAQ-0002`, `MAQ-0003` o `MAQ-0005`, o introdúcelos en el campo manual del escáner.

# 7. Pruebas realizadas
- Pruebas funcionales por bloques (Swagger UI /docs): login válido/inválido, control de permisos por rol (401/403), movimientos de stock y control de stock insuficiente, préstamos, bloqueos por otro usuario y devolución con incidencia (evidencias en carpeta `Capturas proyecto intermodular/7.2 Resultados por bloque pruebas/`).

- Pruebas de concurrencia: ejecución de `python test/test_concurrencia.py` con peticiones simultáneas para verificar el bloqueo atómico en PostgreSQL.

- Pruebas en dispositivo móvil real: validación de los 4 incrementos de la app sobre smartphone Android con Expo Go.

## 8. Trabajos futuros
- Fase 2: endpoints y pantallas para gestión activa de reservas (tabla reservas y stock_reservado ya creados) y panel dedicado de reposición (v_stock_bajo).

- Fase 3: buscador por nombre en la app móvil y generador/impresión de etiquetas QR.

- Evolución técnica: modo offline con cola sincronizada (id_operacion preparado), auditoría fotográfica en préstamos (foto_salida y foto_devolucion preparados), despliegue con HTTPS y almacenamiento cifrado del token.

## 9. Referencias (Fuentes consultadas el 27/10/2026):

- seguridad.py - Autenticación por tokens JWT, contraseñas y comprobación de roles
   Fuente: documentación oficial de FastAPI, "OAuth2 with Password (and hashing), Bearer with JWT tokens" https://fastapi.tiangolo.com/tutorial/security/oauth2-jwt/
   Lo he adaptado: uso HTTPBearer en vez de OAuth2PasswordBearer, el login va con JSON y compruebo las contraseñas con bcrypt directamente.
   Se usa HTTPBearer en vez de OAuth2PasswordBearer, el login va con JSON y se comprueba las contraseñas con bcrypt directamente.
- Librería bcrypt (hash y comprobación de contraseñas): https://pypi.org/project/bcrypt/ 
- Códigos de estado de respuesta HTTP: https://developer.mozilla.org/es/docs/Web/HTTP/Reference/Status
