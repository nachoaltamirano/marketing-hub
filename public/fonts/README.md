# NaN Metrify — fuentes reales

Colocá acá los 5 archivos `.ttf` mencionados en la sección 48 del prompt maestro, con estos nombres exactos (ya están referenciados por nombre en `src/styles/index.css`):

- `NaNMetrifyAStd-Reg.ttf`
- `NaNMetrifyANarrow-Reg.ttf`
- `NaNMetrifyAUltrawide-Reg.ttf`
- `NaNMetrifyAUltrawide-Italic.ttf`
- `NaNMetrifyAUltrawide-BlckIt.ttf`

Mientras no estén estos archivos, la app funciona igual: cada `@font-face` cae automáticamente al stack de system-ui/sans-serif definido como fallback. No hace falta tocar ningún código al agregarlos, solo copiar los archivos en esta carpeta.
