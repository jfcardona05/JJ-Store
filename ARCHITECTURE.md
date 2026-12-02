# Arquitectura

## React y Cloudflare

El catálogo y el panel conservan React, TypeScript, Vite y el sistema visual existente. Cloudflare Workers sirve el build de Vite y enruta `/api/*` al código de servidor antes del fallback de la SPA. En un build servido por el Worker, `/api/catalog` entrega únicamente fichas publicadas y sus campos públicos. Un Worker sin hoja configurada entrega un catálogo vivo vacío. La demo local estática continúa identificada como demostración.

Las rutas del panel cargan inventario solo después de que el servidor valide la sesión. El cliente recibe la cantidad, las reservas y la versión esperada de cada ficha. El identificador interno permite conciliar manualmente con el archivo financiero separado.

## Identidad y permisos

El Worker inicia Google OAuth con flujo de código, PKCE S256 y estado de corta duración. Intercambia el código desde el servidor y consulta Google UserInfo mediante el token de acceso. Exige un correo verificado de Gmail o Google Workspace que esté en la lista de exactamente dos propietarios. La sesión HMAC usa cookie `__Host-`, `Secure`, `HttpOnly` y `SameSite=Lax`, dura dos horas y vuelve a comprobar la lista de propietarios en cada solicitud. La sesión es de tipo portador. Salir borra la cookie del navegador. Rotar `SESSION_SECRET` revoca todas las sesiones y quitar un correo revoca la autorización de esa cuenta.

El Worker exige el origen exacto en las mutaciones y evita caché en las respuestas de API. El panel exige el perfil de pruebas, su origen HTTPS canónico en workers.dev y la activación explícita mediante ADMIN_ENABLED. El perfil base mantiene el panel cerrado. Las credenciales quedan en Cloudflare y las propiedades del script. El navegador recibe solo información de la ficha y estados de acceso.

## Persistencia y concurrencia

Google Sheets contiene una pestaña `Movimientos` con una fila por acción y el estado resultante. Apps Script autentica las solicitudes del Worker con HMAC-SHA-256 y una ventana temporal. El script conserva el diario como fuente de verdad y reconstruye la última versión de cada ficha. Bajo `LockService` compara versión, verifica que la referencia interna sea única y agrega una sola fila para registrar el movimiento y su resultado. El ID de operación evita aplicar dos veces la misma escritura en el diario. Un conflicto se comunica con HTTP 409. Si una conexión cae después de enviar un cambio, recargar el inventario permite comprobar el resultado antes de repetirlo.

El diario está orientado al volumen de una tienda pequeña. Cada consulta reconstruye el inventario leyendo el historial. Si el volumen crece, medir latencia y cuotas antes de migrar el almacenamiento. Conservar copias del diario y evitar ediciones manuales en la pestaña activa.

## Disponibilidad y fotos

- La cantidad en existencia incluye las reservadas. Las libres equivalen a existencia menos reservas. Una venta de reserva reduce las dos cifras. Una venta libre reduce solo el inventario libre. La última venta oculta la ficha agotada. Se pueden publicar referencias nuevas bajo pedido o próximamente sin stock físico.
- Cada celular usado requiere una ficha por unidad, batería, almacenamiento, color, descripción estética y al menos una foto subida. Una unidad vendida se conserva en el historial. Los equipos nuevos idénticos comparten ficha y cantidad.
- La carga pasa por el Worker autenticado. El servidor limita el tamaño, comprueba la firma de formato y firma el upload a Cloudinary con un ID aleatorio. Cloudinary genera un JPEG de hasta 1600 px. La ficha admite hasta seis URLs de la carpeta de JJ Store. Para adjuntar una imagen nueva, el Worker valida un comprobante HMAC emitido tras la carga y vinculado al propietario y la URL. Las fotos ya guardadas en la misma ficha se pueden conservar. El comprobante no se persiste en la hoja ni se incluye en el catálogo. Las URLs de entrega son públicas si alguien las conoce. Ocultar una ficha la retira del catálogo. Para retirar también una URL distribuida, elimina el activo desde la consola de Cloudinary con invalidación de CDN. Usar solo fotografías comerciales, sin rostros, documentos, IMEI ni seriales visibles.
- Eliminar una foto del formulario retira su referencia al guardar. Los activos no referenciados se pueden limpiar desde la consola después de comprobar el inventario y las copias.

Consulta [la guía de activación](docs/INVENTARIO.md) para configurar servicios y probar el flujo desde el teléfono.
