# JJ Store

- Consulta DESIGN.md, ARCHITECTURE.md y ROADMAP.md antes de cambiar la plataforma. Actualiza la documentación afectada por tus cambios.
- Conserva los 27 archivos de references/original. Los HTML de Stitch y sus datos son referencias visuales.
- Trabaja con Node.js 24. Verifica con npm run lint, npm run typecheck, npm test y npm run build. Ejecuta npm run test:e2e tras el build cuando cambien flujos públicos.
- Identifica explícitamente los datos e imágenes de demostración. Usa únicamente datos comerciales confirmados al activar el catálogo real.
- Mantén toda la contabilidad en la hoja independiente de los socios. El panel web gestiona inventario y precio público. La referencia interna permite la conciliación manual.
- Mantén los secretos en la capa de servidor. Las variables VITE_ son públicas. Las mutaciones del inventario deben exigir autenticación, autorización y validación en servidor.
- Mantén las mutaciones de inventario en el Worker y la escritura en el diario firmado de Apps Script. Nunca reescribas las filas existentes de la pestaña `Movimientos`.
- Conserva el acceso de exactamente dos propietarios, la comprobación de origen y el catálogo público proyectado explícitamente. Los datos de las pruebas de panel son locales al navegador de pruebas.
- Consulta [la guía de inventario](docs/INVENTARIO.md) antes de tocar autenticación, carga de fotos o despliegues. Verifica un build de Worker sin credenciales y reserva las pruebas reales para un entorno autorizado.
- Usa el perfil explícito de Wrangler para pruebas y conserva el panel cerrado en el perfil base. La activación de producción requiere autorización y resultados registrados con las dos cuentas reales.
