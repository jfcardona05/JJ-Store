# Activar el inventario desde la nube

El código del panel puede revisarse desde Codex Cloud. Para trabajar con los dos propietarios desde el teléfono, prepara primero un sitio HTTPS de pruebas y una hoja separada de la comercial. Los pasos usan las consolas web de Google, Cloudinary y Cloudflare. La terminal de Codex Cloud sirve para build, pruebas y despliegue autorizado.

## 1. Hoja y Apps Script

1. Crea un archivo de Sheets dedicado exclusivamente al inventario. Crea una pestaña llamada exactamente `Movimientos` y pega la siguiente fila en A1. Cada campo debe ocupar una columna.

   ```text
   operacion	producto	version	fecha	actor	accion	ficha_json
   ```

2. Desde **Extensiones → Apps Script**, pega [Code.gs](../integrations/google/Code.gs). En **Configuración del proyecto → Propiedades de la secuencia de comandos**, crea `INVENTORY_SHEET_ID` con el ID del archivo y `SHEETS_SECRET` con una cadena aleatoria de al menos 32 caracteres. Genera secretos distintos para la hoja y las sesiones. Se puede usar `openssl rand -hex 32` en la terminal de Codex Cloud y copiar cada valor directamente a su consola.
3. En **Implementar → Nueva implementación → Aplicación web**, selecciona **Ejecutar como yo** y acceso **Cualquier persona**. El endpoint debe aceptar solicitudes sin un login de navegador para que el Worker pueda enviar el sobre HMAC. El script rechaza las operaciones que carezcan de HMAC válido. Autoriza con la cuenta propietaria de la hoja y copia la URL terminada en `/exec`. Si una política de Workspace impide el acceso público al endpoint, se necesita habilitarlo en un proyecto permitido antes de seguir.
4. Protege la pestaña contra cambios manuales. Para cambiar el código del script, edita la implementación vigente, selecciona **Nueva versión** y conserva su URL. Mantén la cuenta que ejecuta el script con acceso a la hoja.

## 2. Cloudflare y Google OAuth

1. Crea un Worker separado para pruebas o conecta el repositorio en **Workers & Pages**. Configura `npm run build` como comando de build y `npx wrangler deploy` como comando de despliegue. Para una prueba desde Codex Cloud, ejecuta `npm ci`, `npm run build` y, con acceso a Cloudflare autorizado, `npx wrangler deploy --name jj-store-pruebas`. La configuración predeterminada sirve los archivos de `dist` junto con la API.
2. Obtén la URL HTTPS de pruebas y define ese origen exacto en `APP_ORIGIN`. Usa una sola URL canónica, sin barra final. Ejemplo de formato `https://jj-store-pruebas.<subdominio>.workers.dev`.
3. En **Google Auth Platform**, configura marca y audiencia. Si la aplicación es externa y está en modo de pruebas, agrega como usuarios de prueba las dos cuentas de Gmail o Workspace. En **Clientes**, crea un cliente OAuth de tipo **Aplicación web** y registra como URI autorizado de redirección `<APP_ORIGIN>/api/auth/callback`. El flujo utiliza los scopes `openid email`.
4. En la configuración del Worker, agrega estas variables. Usa el tipo **Secret** para los valores marcados como secreto. Guarda allí las credenciales mediante las consolas de los servicios.

   | Variable | Valor |
   | --- | --- |
   | `APP_ORIGIN` | Origen HTTPS exacto del Worker |
   | `GOOGLE_CLIENT_ID` | ID del cliente OAuth web |
   | `GOOGLE_CLIENT_SECRET` | Secreto OAuth |
   | `OWNER_EMAILS` | Dos correos verificados separados por coma, como secreto |
   | `SESSION_SECRET` | Secreto aleatorio independiente de al menos 32 caracteres |
   | `SHEETS_ENDPOINT` | URL de Apps Script terminada en `/exec` |
   | `SHEETS_SECRET` | Mismo secreto HMAC de Apps Script |
   | `CLOUDINARY_CLOUD_NAME` | Nombre del entorno de producto de Cloudinary |
   | `CLOUDINARY_API_KEY` | Clave de API de Cloudinary, como secreto |
   | `CLOUDINARY_API_SECRET` | Secreto de API de Cloudinary |

   Configura los tres valores de Cloudinary para habilitar la carga. El panel indica cuándo está pendiente. Usa un entorno de producto dedicado a JJ Store. El Worker usa una carga firmada de imágenes. Puedes crear una clave exclusiva para esta integración. Las fotos se entregan por CDN con URL pública y un identificador aleatorio.
5. Si se activa un dominio de producción, crea o actualiza el cliente OAuth, el URI de redirección y `APP_ORIGIN` para ese dominio. Usa otra hoja, otro HMAC y otro secreto de sesión para producción. Configura `VITE_WHATSAPP_NUMBER` y `VITE_INSTAGRAM_URL` como variables de build para los canales públicos cuando estén confirmados.

## 3. Verificación con las cuentas reales

- Abre `/admin` con las dos cuentas autorizadas y prueba también una tercera cuenta. Desde una ventana privada, la API `/api/inventory` debe devolver 401 cuando OAuth esté configurado.
- Crea un lote en la hoja de pruebas y una unidad usada oculta. Sube una foto desde el teléfono. Si el teléfono entrega un formato que Cloudinary rechaza, guarda una copia JPEG y vuelve a subirla.
- Desde los dos dispositivos, abre la misma ficha. Reserva una unidad desde uno y repite la acción desde la ficha antigua del otro. El segundo debe mostrar el conflicto. Actualiza y confirma que la reserva se registró una sola vez.
- Publica y oculta una ficha. Abre el catálogo en una nueva pestaña y verifica el resultado. Prueba venta libre, liberación de una reserva, venta de una reserva y archivo. Cierra sesión y confirma que solo aparece la pantalla de acceso.
- Antes de usar el inventario comercial, revisa el catálogo de producción vacío y agrega únicamente equipos verificados. Mantén finanzas en el archivo separado.

## Operación y recuperación

Accede al panel desde el navegador del teléfono. Usa **Actualizar** antes de repetir una operación si la conexión se corta. Examina las filas por referencia interna en el JSON, por identificador de producto o por fecha. Para respaldar, exporta o crea una copia privada de toda la hoja. Para recuperar, restaura una copia como nuevo archivo y cambia `INVENTORY_SHEET_ID` en Apps Script después de comprobar las columnas y versiones. Si cambia una cuenta propietaria, actualiza la lista en Cloudflare. Si se pierde un dispositivo o se sospecha exposición de cookies, rota `SESSION_SECRET` y vuelve a iniciar sesión.
