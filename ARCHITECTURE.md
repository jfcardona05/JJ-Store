# Arquitectura

## Implementado

React y TypeScript con Vite y rutas públicas mediante React Router. La interfaz usa CSS local, variables de diseño y Lucide. Los estilos se mantienen en CSS para controlar la composición editorial y tener una sola fuente de tokens en esta etapa.

El contrato CatalogSource permite sustituir demoSource por un adaptador HTTP. Product contiene los campos públicos. InventoryProduct agrega referencia, cantidad, visibilidad y metadatos de operación. El servidor futuro construirá un DTO con lista explícita de campos públicos antes de responder. Los filtros públicos se guardan en la URL y funcionan sin persistencia local.

Las rutas directas requieren fallback SPA. GitHub Actions verifica el código y el build. La publicación se configurará cuando se autorice Cloudflare.

## Diseño para las siguientes fases

- Cloudflare Workers con archivos estáticos y API del mismo origen. Mantener acceso de escritura en el Worker o en una única capa de mutaciones. Confirmar cuotas y conectividad antes de elegir la implementación final.
- Google Sheets para productos, categorías, reservas y movimientos administrativos. Google Sheets API sirve para lecturas y operaciones por lotes. Las escrituras concurrentes necesitan serialización y comprobación de versión. Evaluar un Apps Script con LockService para mutaciones o un coordinador en Cloudflare si las cuotas lo permiten. Una lectura seguida de una escritura directa a Sheets no ofrece por sí sola control de concurrencia.
- Google OAuth para los dos socios. Validar emisor, audiencia, expiración, identidad verificada y lista de propietarios en servidor. Usar sesión segura y protección contra solicitudes cruzadas en operaciones de escritura.
- Cloudinary con carga firmada tras autenticación. Restringir formatos, tamaño y carpeta. Guardar URL y public_id de las fotos. Aplicar políticas de reemplazo y eliminación con el inventario.
- En stock exige cantidad disponible positiva. Las reservas consumen capacidad y deben registrarse junto al cambio de estado. Cada celular usado es una unidad independiente, con fotos, batería y observaciones propias. Los nuevos idénticos pueden agruparse por configuración.
- Finanzas en su archivo independiente. La referencia interna permite relacionar manualmente ambos registros. El catálogo muestra el precio público opcional.
