# Logo Saucony — 3 versiones de color

Colocá acá las 3 versiones de color del logo (sección 47 del prompt maestro). El componente `Logo` (`src/components/brand/Logo.tsx`) las busca por estos nombres exactos, probando primero `.svg` y si no existe cae a `.png`:

- `saucony-logo-on-dark` — versión que da mejor contraste sobre fondos oscuros (ej. sidebar `#272527`).
- `saucony-logo-on-light` — versión que da mejor contraste sobre fondos claros (ej. `#DBD9D9` / blanco).
- `saucony-logo-full-color` — versión a color completo, se usa cuando el fondo lo permite; si no está, se usa la versión on-dark/on-light según corresponda.

Mientras no estén estos archivos, la app muestra un wordmark de texto "SAUCONY" como placeholder en su lugar, así que no hace falta nada más para seguir trabajando — simplemente copiá los archivos acá cuando los tengas.

Estos mismos archivos se usan luego para generar el ícono `.ico` de la app (fase de packaging), eligiendo la versión que mejor se lea en tamaños chicos.
