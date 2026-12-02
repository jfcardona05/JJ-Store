# JJ Store

Catálogo de tecnología en Colombia. Incluye un sitio público y un panel de inventario para dos propietarios, con un Worker para autenticación, acceso a Sheets y carga de fotos. La vista estática local usa fichas de demostración identificadas.

## Ejecutar

Requiere Node.js 24.

```sh
npm ci
npm run dev
```

Copia `.env.example` a `.env.local` para configurar el número comercial y la cuenta oficial. Estas variables son públicas y se incorporan al build. Cambiar los canales requiere reconstruir el sitio.

## Verificar

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Las pruebas de navegador usan el build de producción. Para usar Chromium del sistema, define `PLAYWRIGHT_CHROMIUM_PATH` con su ruta. Los perfiles de iPhone, Android y tablet emulan tamaño y entrada en Chromium.

## Panel y Worker

El panel de la vista estática muestra el estado de configuración. Para construir y servir la API localmente, ejecuta `npm run build` y `npm run dev:worker`. Sin las integraciones, el Worker devuelve un catálogo público vacío y mantiene cerrado el acceso de propietarios. La autenticación real exige HTTPS y configuración externa.

- Ejecuta `npm run check:staging` después del build para verificar el paquete Cloudflare de pruebas.
- [Activar y operar el inventario](docs/INVENTARIO.md)

## Proyecto

- [Planificación](ROADMAP.md)
- [Diseño](DESIGN.md)
- [Arquitectura](ARCHITECTURE.md)
- [Recursos originales](references/original/)
- [Capturas de revisión](docs/screenshots/)
