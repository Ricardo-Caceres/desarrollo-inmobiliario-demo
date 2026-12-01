# Orvale Desarrollos (demo ficticia)

Demo de sitio web para desarrollos inmobiliarios. **Es un proyecto ficticio de demostración**: la desarrolladora (Orvale Desarrollos) y sus desarrollos (Lumarel Tulum, Obsidia Polanco) no existen. Diseñado y desarrollado por Ricardo Cáceres.

*Fictional demo project — designed and built by Ricardo Cáceres.*

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, zod, vitest. i18n propio en/es con rutas `/en` y `/es`. Contenido local o desde Contentful (`CONTENT_SOURCE`, ver más abajo).

## Comandos

- `pnpm dev` — desarrollo
- `pnpm lint` — ESLint
- `pnpm typecheck` — TypeScript
- `pnpm test` — vitest
- `pnpm test:e2e` — Playwright (escritorio 1280 y móvil 375) contra el build: corre `pnpm build` antes. En local usa el Chrome instalado.
- `pnpm build` / `pnpm start` — producción

## Contenido y Contentful

El sitio lee el contenido a través de `ContentRepository` (`lib/content/repository.ts`). `CONTENT_SOURCE` elige la fuente:

- `local` (por defecto): datos tipados en `lib/content/local`.
- `contentful`: Content Delivery API con `CONTENTFUL_SPACE_ID`, `CONTENTFUL_ACCESS_TOKEN` y `CONTENTFUL_ENVIRONMENT` (por defecto `master`). Sin credenciales, el build falla con un mensaje claro.

Las dos fuentes pasan por el mismo `contentSchema` (zod), así que un error de datos en el CMS (traducción faltante, baños que no coinciden con la planta, unidad que apunta a un prototipo inexistente) se detecta en el build, no en producción.

### Modelo en Contentful

Idiomas: `en-US` (por defecto) y `es-MX`. Campos marcados con (L) son localizados.

| Tipo | Campos |
|---|---|
| `developer` (una sola entrada) | `name`, `tagline` (L), `about` (L) |
| `development` | `order` (número), `slug`, `name`, `city` (`tulum`/`cdmx`), `neighborhood` (L), `address` (L), `location` (Location), `status` (`presale`/`construction`/`ready`), `deliveryDate` (`AAAA-MM`), `currency` (`USD`/`MXN`), `tagline` (L), `description` (L), `amenities`, `unitTypes`, `units`, `paymentPlans` (referencias) |
| `amenity` | `key`, `label` (L) |
| `unitType` | `key`, `name` (L), `bedrooms`, `bathrooms`, `interiorM2`, `terraceM2`, `rooms` (JSON: `[{ id, kind, label: { en, es }, x, y, w, h }]`, en metros, retícula de 0.5) |
| `unit` | `code` (p. ej. `A-101`), `unitType` (referencia), `floor`, `view`, `price`, `status` (`available`/`reserved`/`sold`) |
| `paymentPlan` | `key`, `name` (L), `downPaymentPct`, `installmentsPct`, `onDeliveryPct`, `installmentsMonths`, `discountPct` |

Las unidades son entradas propias para que ventas cambie el estatus de cada una desde el CMS. Como el sitio es estático, un cambio en Contentful se publica con un nuevo build (por ejemplo, un webhook de Contentful al deploy hook de Vercel).

## Licencia

Código visible solo para evaluación: **todos los derechos reservados**. Puedes leerlo, pero no se concede licencia para usarlo, modificarlo ni desplegarlo sin permiso por escrito. Ver [`LICENSE`](LICENSE).

*Source code is visible for evaluation only — all rights reserved. See [`LICENSE`](LICENSE).*

## Enlaces

- Sitio: https://desarrollo-inmobiliario-demo.vercel.app
- Portafolio: https://rick-caceres.vercel.app
- Repo: https://github.com/Ricardo-Caceres/desarrollo-inmobiliario-demo
