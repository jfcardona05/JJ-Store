# JJ Store · activación de pruebas desde el celular

El entorno de pruebas usa un Worker independiente llamado `jj-store-pruebas`, una hoja desechable, un cliente OAuth de pruebas y credenciales separadas. Abre los paneles desde Chrome o Safari. Si Sheets o Apps Script intentan abrir la aplicación móvil o esconden opciones, pide **Sitio de escritorio** y vuelve a abrir la URL en el navegador. Usa pestañas separadas para las consolas. Los pasos de Cloudflare con GitHub pueden hacerse sin terminal.

## 1. Cloudflare · crear el sitio de pruebas

1. En **Workers & Pages → Create application**, conecta el repositorio `jfcardona05/JJ-Store` y elige el nombre **jj-store-pruebas**. Usa la rama `inventory-admin` del PR #1 como rama de despliegue de este Worker y la raíz del repositorio como directorio. Autoriza a la integración solo para este repositorio. Deshabilita compilaciones de otras ramas y URLs de vista previa. Usa **Workers Free**.
2. Configura Node 24 con la variable de **build** `NODE_VERSION=24`, el comando de build `npm run build` y el comando de despliegue `npm run deploy:staging`. La primera versión puede arrancar vacía, con el panel cerrado. Si activas los builds conectados a GitHub, futuros cambios en esta rama actualizan el Worker de pruebas.
3. En **Settings → Domains & Routes**, confirma la URL `https://jj-store-pruebas.<subdominio>.workers.dev`. Usa ese origen exacto en los siguientes pasos. Mantén el dominio comercial fuera de este Worker.
4. Alternativa si ya tienes acceso autorizado en Codex Cloud. Ejecuta los comandos desde la raíz de la rama del PR. La verificación local termina en el tercer comando.

   ```bash
   npm ci
   npm run build
   npm run check:staging

   # Opcional, para el operador autorizado que elija desplegar en pruebas.
   npx wrangler login
   npm run deploy:staging
   ```

   `check:staging` genera el paquete y termina sin desplegar. Si el flujo de login de la CLI redirige a un localhost inaccesible desde el celular, usa la conexión GitHub de Cloudflare en el navegador. No hace falta crear un token de Cloudflare para esa ruta.

## 2. Google Sheets y Apps Script · crear la hoja de pruebas

1. Abre [Google Sheets](https://sheets.google.com) y crea una hoja privada dedicada a pruebas. Cambia el nombre de la pestaña a **Movimientos** y pega la siguiente fila en A1. Verifica que aparezcan siete columnas en A1:G1. Si se pega en una sola celda, introduce cada encabezado por separado.

   ```text
   operacion	producto	version	fecha	actor	accion	ficha_json
   ```

2. Copia el ID situado entre `/d/` y `/edit` en la URL de la hoja. Abre **Extensiones → Apps Script** o crea un proyecto independiente en [Apps Script](https://script.google.com/home) con la misma cuenta propietaria. Abre [Code.gs](../integrations/google/Code.gs) en GitHub, usa **Raw** y copia el código al editor. Guarda el proyecto.
3. En **Configuración del proyecto → Propiedades de la secuencia de comandos**, agrega `INVENTORY_SHEET_ID` con el ID de la hoja y `SHEETS_SECRET` con un valor aleatorio de 32 bytes. Genera el secreto en un gestor de contraseñas de confianza, con al menos 43 caracteres aleatorios, o con `openssl rand -hex 32` en una terminal privada. Genera otro valor independiente para `SESSION_SECRET`. Transfiere cada secreto directamente entre las consolas privadas que lo necesitan. Usa el gestor de contraseñas para guardar una copia.
4. En **Implementar → Nueva implementación → Aplicación web**, selecciona **Ejecutar como yo** y acceso **Cualquier persona**. El endpoint recibe solicitudes de Cloudflare sin una sesión de Google y verifica la firma HMAC antes de leer la hoja. Autoriza con la cuenta que tiene acceso a la hoja y copia la URL terminada en `/exec`. Si Workspace impide esa opción, revisa la política con el administrador de Google antes de continuar.
5. Protege la pestaña contra la edición manual. Para actualizar el script usa **Implementar → Gestionar implementaciones → Editar → Nueva versión**. Así conservas la URL que ya tiene Cloudflare.

## 3. Google Cloud · autorizar las dos cuentas

1. En [Google Cloud Console](https://console.cloud.google.com), crea un proyecto de pruebas. Abre **Google Auth Platform** y completa **Branding** con los datos reales de JJ Store.
2. En **Audience**, usa **External → Testing** si vas a usar Gmail o cuentas de organizaciones distintas. Agrega como usuarios de prueba exactamente los dos correos de propietarios. En una organización Workspace que controle ambas cuentas se puede usar una audiencia interna. La lista del Worker se aplica igualmente.
3. En **Clients → Create client**, elige **Web application**. Registra en **Authorized redirect URIs** la URL exacta `https://jj-store-pruebas.<subdominio>.workers.dev/api/auth/callback`. El flujo de servidor usa `openid email`. Conserva el ID y el secreto en sus consolas. El acceso a Sheets sigue pasando por Apps Script y sus permisos sobre la hoja.
4. Para probar el rechazo de una cuenta distinta por el **Worker**, primero usa la prueba sin sesión que se describe abajo. Si la audiencia de Google bloquea una tercera cuenta antes del callback, ese resultado solo confirma el bloqueo de Google. Para verificar también el rechazo del Worker, autoriza temporalmente una tercera cuenta de prueba en la audiencia de Google sin agregarla a `OWNER_EMAILS` y retírala al terminar.

## 4. Cloudinary · habilitar fotos

1. En la [consola de Cloudinary](https://console.cloudinary.com), usa el plan Free y un entorno o cuenta de pruebas separado del comercial. Copia el **Cloud name** y crea una clave específica para el Worker desde **Settings → API Keys**. Usa carga firmada. Mantén deshabilitados los presets de carga sin firma que no necesites.
2. Usa solo fotos de producto aptas para publicación. Las URLs de Cloudinary pueden abrirse directamente con el enlace incluso tras ocultar la ficha. Para retirar una imagen ya compartida, elimina el activo con invalidación de CDN. Evita fotos con rostros, documentos, IMEI o seriales visibles.

## 5. Cloudflare · aplicar variables de ejecución

En **Workers & Pages → jj-store-pruebas → Settings → Variables and Secrets** agrega los siguientes valores. Selecciona el tipo de cada fila. Estos son valores de **ejecución** del Worker. La tabla incluye únicamente nombres y descripciones.

| Nombre | Tipo | Valor |
| --- | --- | --- |
| `APP_STAGE` | Texto, desde Wrangler | El perfil de pruebas fija `staging`. |
| `APP_ORIGIN` | Texto | Origen HTTPS de pruebas, sin barra al final. |
| `GOOGLE_CLIENT_ID` | Texto | ID del cliente OAuth web de pruebas. |
| `GOOGLE_CLIENT_SECRET` | Secret | Secreto del cliente OAuth. |
| `OWNER_EMAILS` | Secret | Los dos correos separados por coma. |
| `SESSION_SECRET` | Secret | Valor aleatorio independiente. |
| `SHEETS_ENDPOINT` | Secret | URL `/exec` de Apps Script de pruebas. |
| `SHEETS_SECRET` | Secret | Mismo valor que configuraste en Apps Script. |
| `CLOUDINARY_CLOUD_NAME` | Texto | Cloud name de pruebas. |
| `CLOUDINARY_API_KEY` | Secret | Clave de API de pruebas. |
| `CLOUDINARY_API_SECRET` | Secret | Secreto de esa clave de API. |
| `ADMIN_ENABLED` | Texto | Agrega `true` al final, cuando hayas revisado las demás variables. |

Guarda y despliega la versión del **Worker de pruebas** al confirmar los cambios pendientes del panel. El perfil Wrangler conserva las variables del dashboard. Introduce credenciales solo en **Secrets** y en **Script Properties**. Las variables `VITE_*` se incorporan al sitio público y se reservan para contactos comerciales confirmados cuando corresponda.

## 6. Validación desde dos sesiones independientes

Abre la URL de pruebas en los dos teléfonos o usa perfiles de navegador con sesiones separadas. Registra la fecha, el commit, el navegador y el resultado de cada paso. Guarda el registro sin correos privados ni capturas de credenciales.

| Prueba | Resultado esperado |
| --- | --- |
| En una ventana privada abre `/api/inventory`. | 401 al estar configurado el acceso. 503 mientras falte configuración o el panel esté desactivado. |
| Inicia sesión en `/admin` con cada cuenta autorizada y luego prueba la tercera. | Las dos cuentas ven el panel. La tercera queda fuera. |
| Crea un lote nuevo con tres unidades y una ficha de celular usado. Carga una foto desde el teléfono. | El lote conserva la cantidad. El usado exige batería, capacidad, color, estado estético y foto. Si Cloudinary rechaza HEIC, prueba con JPEG. |
| Con ambos propietarios abre la misma ficha. El primero reserva dos. El segundo intenta guardar desde su versión anterior. | La segunda cuenta recibe un conflicto. Después de actualizar se ven dos reservas y una unidad libre. La hoja añade una fila por cada operación aceptada. |
| Vende una unidad libre, libera una reserva y marca otra venta reservada. | Las reservas y el stock cambian por las cantidades correctas. El archivo requiere resolver las reservas pendientes. |
| Publica y oculta una ficha de prueba. Abre el catálogo en otra pestaña. | Solo se ve la ficha publicada. El catálogo excluye referencia interna, cantidad exacta y operador. |
| Cierra sesión y vuelve a abrir `/api/inventory`. | 401 en la sesión cerrada. |

Si se corta la conexión después de enviar un cambio, toca **Actualizar** y verifica la ficha y el diario antes de repetirlo. Para detener la operación activa, pon `ADMIN_ENABLED=false` y aplica el cambio en Cloudflare. Para revocar una sesión posiblemente expuesta, rota `SESSION_SECRET`. La rotación pide un nuevo inicio de sesión y volver a subir las fotos pendientes de guardar. Las fotos ya guardadas se conservan.

## Límites gratuitos y paso a producción

Usa Workers Free, Apps Script con su cuota estándar, una hoja pequeña de pruebas y Cloudinary Free. Revisa las métricas de solicitudes del Worker, ejecuciones de Apps Script y créditos de Cloudinary. Cada lectura reconstruye el diario. Prueba con pocas fichas y fotos; evita sondeos automáticos y borra del entorno de pruebas las imágenes que ya no necesites. Si se alcanza una cuota, pausa pruebas y revisa el consumo antes de volver a intentar. La guía no requiere activar facturación.

La configuración base de Wrangler mantiene la URL `workers.dev` deshabilitada y el servidor restringe el panel al Worker de pruebas. La activación en producción requiere un cambio deliberado posterior, la autorización explícita y el registro satisfactorio de la matriz con ambas cuentas reales. Para copias, exporta o duplica la hoja de forma privada. Para recuperar, valida las columnas y versiones de la copia antes de cambiar `INVENTORY_SHEET_ID`.
