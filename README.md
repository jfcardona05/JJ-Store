# JJ Store

Catálogo de tecnología en Colombia. La primera entrega incluye el sitio público y una fuente de demostración. Cada ficha de ejemplo distingue el estado y el precio ilustrativos del inventario comercial.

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

## Proyecto

- [Planificación](ROADMAP.md)
- [Diseño](DESIGN.md)
- [Arquitectura](ARCHITECTURE.md)
- [Recursos originales](references/original/)
- [Capturas de revisión](docs/screenshots/)
