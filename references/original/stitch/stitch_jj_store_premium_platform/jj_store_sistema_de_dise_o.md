---
name: "JJ Store — Precision Tech Design System"
description: "Sistema de diseño editorial y minimalista de alto contraste para JJ Store, inspirado en su logotipo metálico con acentos azul eléctrico, cian luminoso y rojo eléctrico."
---

## Overview

JJ Store proyecta una identidad tecnológica independiente de alto nivel en Colombia: minimalismo técnico de precisión, contrastes nítidos entre blanco puro, negro profundo y gris metálico, y acentos cromáticos contenidos inspirados directamente en el logotipo original de la marca. La interfaz está diseñada para transmitir confianza, transparencia y exclusividad tanto a compradores jóvenes como a clientes que buscan asesoría clara y directa por WhatsApp, sin carritos de compra ni fricción de marketplace genérico.

El sistema adopta una polaridad **Light Studio** como base dominante (`#FFFFFF` y `#F4F4F6`) para maximizar la legibilidad y resaltar la fotografía de producto en sus colores reales, combinada con bloques de contraste **Obsidian** (`#131313` / `#080808`) en composiciones Bento Grid y secciones editoriales clave.

## Colors

La paleta parte de los colores exactos de marca definidos por JJ Store y los integra con roles semánticos contrastados (WCAG AA ≥ 4.5:1):

- **Blanco puro (`#FFFFFF`) y Gris claro (`#F4F4F6`)**: Lienzo principal y contenedores de catálogo para fotografía limpia.
- **Negro profundo (`#080808`) y Gris metálico (`#C0C0C0`)**: Tipografía de alto impacto, bordes sutiles, superficies técnicas y bloques de contraste.
- **Azul eléctrico (`#0066FF`), Cian luminoso (`#00D9FF`) y Rojo eléctrico (`#FF2038`)**: Acentos visuales contenidos inspirados en el logotipo. Nunca dominan fondos completos; se reservan para acciones principales, indicadores de estado, acentos de borde o micro-indicadores.
- **Estados semánticos**: Verde esmeralda para disponibilidad inmediata y salud óptima de batería; ámbar para últimas unidades o reservas; rojo para agotado o alertas.

```yaml
colors:
  pure-white: "#FFFFFF"
  studio-gray: "#F4F4F6"
  metallic-silver: "#C0C0C0"
  deep-obsidian: "#080808"
  electric-blue: "#0066FF"
  luminous-cyan: "#00D9FF"
  electric-red: "#FF2038"
  status-available: "#0F7B45"
  status-available-bg: "#E8F7EF"
  status-warning: "#9A5B00"
  status-warning-bg: "#FFF4E0"
  status-reserved: "#0050CB"
  status-reserved-bg: "#EEF0FF"
  light:
    primary: "#0050CB"
    on-primary: "#FFFFFF"
    primary-container: "#0066FF"
    on-primary-container: "#F8F7FF"
    secondary: "#BB0021"
    on-secondary: "#FFFFFF"
    secondary-container: "#FF2038"
    on-secondary-container: "#1C1B1C"
    tertiary: "#006275"
    on-tertiary: "#FFFFFF"
    tertiary-container: "#00D9FF"
    on-tertiary-container: "#001F26"
    error: "#BA1A1A"
    on-error: "#FFFFFF"
    error-container: "#FFDAD6"
    on-error-container: "#93000A"
    background: "#FFFFFF"
    on-background: "#080808"
    surface: "#FFFFFF"
    surface-dim: "#E5E2E1"
    surface-bright: "#FFFFFF"
    surface-container-lowest: "#FFFFFF"
    surface-container-low: "#F4F4F6"
    surface-container: "#ECECEF"
    surface-container-high: "#E2E2E7"
    surface-container-highest: "#D8D8DF"
    on-surface: "#080808"
    surface-variant: "#DEE2F5"
    on-surface-variant: "#424656"
    outline: "#727687"
    outline-variant: "#C0C0C0"
    inverse-surface: "#131313"
    inverse-on-surface: "#F4F4F6"
    inverse-primary: "#B3C5FF"
    shadow: "#000000"
    scrim: "#000000"
  dark:
    primary: "#B3C5FF"
    on-primary: "#002B75"
    primary-container: "#0066FF"
    on-primary-container: "#F8F7FF"
    secondary: "#FFB3AF"
    on-secondary: "#68000D"
    secondary-container: "#FF2038"
    on-secondary-container: "#1C1B1C"
    tertiary: "#00D9FF"
    on-tertiary: "#003641"
    tertiary-container: "#007D94"
    on-tertiary-container: "#EEFAFF"
    error: "#FFB4AB"
    on-error: "#690005"
    error-container: "#93000A"
    on-error-container: "#FFDAD6"
    background: "#131313"
    on-background: "#F4F4F6"
    surface: "#131313"
    surface-dim: "#0E0E0E"
    surface-bright: "#2A2A2A"
    surface-container-lowest: "#080808"
    surface-container-low: "#1C1B1B"
    surface-container: "#201F1F"
    surface-container-high: "#2A2A2A"
    surface-container-highest: "#353534"
    on-surface: "#F4F4F6"
    surface-variant: "#424656"
    on-surface-variant: "#C2C6D8"
    outline: "#8C90A1"
    outline-variant: "#424656"
    inverse-surface: "#FFFFFF"
    inverse-on-surface: "#080808"
    inverse-primary: "#0054D6"
    shadow: "#000000"
    scrim: "#000000"
```

## Typography

Sistema tipográfico técnico-editorial de tres roles:
- **Space Grotesk** (`headline`): Títulos geométricos contundentes con tracking ajustado para jerarquía editorial.
- **Instrument Sans** (`body`): Cuerpo de texto neo-grotesco de altísima legibilidad en descripciones, especificaciones y formularios.
- **Space Mono** (`mono`): Cifras en pesos colombianos (COP), porcentajes de salud de batería, capacidades (`256 GB`), referencias (`JJ-001`) y métricas financieras con `tabular-nums`.

Todos los niveles superiores a `32px` incluyen su equivalente `-mobile` para adaptación nativa.

```yaml
typography:
  display-lg:
    fontFamily: "Space Grotesk"
    fontSize: 56px
    fontWeight: 700
    lineHeight: 62px
    letterSpacing: -1.5px
  display-lg-mobile:
    fontFamily: "Space Grotesk"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.75px
  display-md:
    fontFamily: "Space Grotesk"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 46px
    letterSpacing: -1px
  display-md-mobile:
    fontFamily: "Space Grotesk"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Space Grotesk"
    fontSize: 32px
    fontWeight: 600
    lineHeight: 38px
    letterSpacing: -0.5px
  headline-md:
    fontFamily: "Space Grotesk"
    fontSize: 24px
    fontWeight: 600
    lineHeight: 30px
    letterSpacing: -0.25px
  headline-sm:
    fontFamily: "Space Grotesk"
    fontSize: 20px
    fontWeight: 600
    lineHeight: 26px
    letterSpacing: -0.2px
  title-lg:
    fontFamily: "Instrument Sans"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: 0px
  title-md:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Instrument Sans"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 21px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0.1px
  label-lg:
    fontFamily: "Instrument Sans"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0.1px
  label-md:
    fontFamily: "Instrument Sans"
    fontSize: 12px
    fontWeight: 600
    lineHeight: 16px
    letterSpacing: 0.2px
  label-sm:
    fontFamily: "Instrument Sans"
    fontSize: 11px
    fontWeight: 600
    lineHeight: 14px
    letterSpacing: 0.4px
  mono-md:
    fontFamily: "Space Mono"
    fontSize: 14px
    fontWeight: 700
    lineHeight: 20px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "Space Mono"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0.2px
```

## Layout & Spacing

El sistema utiliza una retícula fluida en móvil (margen lateral de `16px`, 4 columnas) y una retícula de ancho máximo controlado (`1280px`) de 12 columnas en escritorio con canales de `24px`. Las composiciones Bento Grid combinan tarjetas asimétricas de 4, 6 y 8 columnas con espacios en blanco amplios para evitar la saturación visual de los marketplaces genéricos.

La escala base es de `4px` con ritmo estricto de `8px`.

```yaml
spacing:
  gutter-xs: 4px
  gutter-sm: 8px
  gutter-md: 16px
  gutter-lg: 24px
  gutter-xl: 32px
  section: 64px
  page-margin: 24px
```

## Elevation & Depth

Se emplea **jerarquía tonal y bordes de precisión de 1px** (`outline-variant` `#C0C0C0` en claro, `#424656` en oscuro) en lugar de sombras pesadas o glassmorphism excesivo. Las tarjetas de producto reposan sobre `surface-container-low` (`#F4F4F6`) o `surface-container-lowest` (`#FFFFFF`) con borde sutil metálico. En hover, la elevación cambia por contraste de borde (`#080808` o `#0066FF`) y un desplazamiento vertical mínimo, nunca por resplandores neón difusos.

## Shapes

Geometría arquitectónica precisa: radios contenidos que transmiten ingeniería industrial sin caer en bordes excesivamente redondeados ni en esquinas totalmente crudas.

```yaml
rounded:
  sm: 6px
  DEFAULT: 10px
  md: 12px
  lg: 16px
  xl: 20px
  full: 9999px
```

## Motion & Micro-interaction

Las transiciones son secas, rápidas y mecánicas: responden en `120ms` a interacciones directas (hover, focus, selección de variantes) y en `240ms` para apertura de paneles o filtros móviles. Se anima únicamente `transform`, `opacity` y `color`/`border-color`, respetando `prefers-reduced-motion`.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 240ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 160ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tono**: Directo, experto, transparente y cercano. Sin tecnicismos innecesarios ni exageraciones comerciales ("revolucionario", "increíble").
- **Mayúsculas**: Sentence case en títulos y botones (`Explorar catálogo`, `Consultar por WhatsApp`). Solo abreviaturas técnicas en mayúsculas (`COP`, `GB`, `USB-C`, `IMEI`).
- **Precios y cifras**: Formato colombiano claro (`$ 4.890.000 COP`) en tipografía monoespaciada tabular.
- **Transparencia en usados**: Cada equipo Grado A muestra su salud de batería real (`94%`), capacidad, color y observaciones específicas de la unidad, sin inventar certificaciones ni garantías no definidas.
- **Restricciones obligatorias**: Sin carrito de compras, sin pasarela de pagos, sin registro de clientes, y el logotipo original de JJ Store (`uploads/logotipo-futurista-jj-store-2ce327.png`) se mantiene intacto.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Badge** → `@components/badge.html` — `badge-numeric`, `badge-dot`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Table** → `@components/table.html` — `table-standard`, `table-interactive`, `table-selectable`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`
