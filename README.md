# Marketing Hub

App de escritorio (Windows) para organizar el trabajo de marketing: proyectos, temas, tareas con subtareas, follow-ups, calendario, recursos, favoritos, búsqueda, papelera y backups en Excel.

**Stack:** [Tauri 2](https://tauri.app) (Rust) + React 19 + TypeScript + Vite + Tailwind CSS 4. Los datos se guardan en SQLite, de forma local.

---

## Requisitos (una sola vez)

1. **Node.js** 20 o superior: <https://nodejs.org>
2. **Rust**: <https://rustup.rs> (en Windows instala la toolchain `stable-x86_64-pc-windows-msvc`).
3. **Visual Studio Build Tools 2022** con la carga de trabajo *"Desarrollo para el escritorio con C++"*.
4. **WebView2**: ya viene con Windows 10/11.

Después, en la carpeta del proyecto:

```bash
npm install
```

## Comandos

| Qué | Comando |
|---|---|
| Correr la app en modo desarrollo (recarga al guardar) | `npm run tauri dev` |
| Generar el instalador `.exe` | `npm run tauri build` |
| Chequear tipos del frontend | `npx tsc -b` |
| Chequear que compile el backend | `cd src-tauri && cargo check` |

El instalador queda en `src-tauri/target/release/bundle/nsis/Marketing Hub_<versión>_x64-setup.exe`.
Para una versión nueva, subí el número `version` en `package.json`, `src-tauri/Cargo.toml` y `src-tauri/tauri.conf.json`.

## Estructura

```
src/                          Frontend (React)
  App.tsx                     Rutas de todas las pantallas
  lib/api.ts                  Un wrapper por cada comando de Rust  ← empezar por acá
  lib/types.ts                Tipos de los datos (espejo de src-tauri/src/models.rs)
  pages/                      Una página por pantalla del menú
  components/                 Piezas reutilizables (fila de tarea, modales, editor de texto…)
  store/ui.ts                 Estado de interfaz (menú colapsado, vista rápida de tarea)
  styles/index.css            Colores y tipografías de la marca (Tailwind @theme)
public/
  fonts/                      Fuentes NaN Metrify
  brand/                      Logo (ver README de esa carpeta)

src-tauri/                    Backend (Rust)
  src/lib.rs                  Arranque: base de datos, backup diario, bandeja, notificaciones, comandos
  src/commands/mod.rs         Todos los comandos que llama el frontend
  src/repositories/           Consultas SQL, un archivo por tabla
  src/models.rs               Estructuras que viajan al frontend
  src/db/                     Apertura de SQLite y migraciones
  src/excel/                  Exportar / importar backup en .xlsx
  src/backup.rs               Backups locales .sqlite3 (diario y antes de importar)
  src/notifications/          Avisos de Windows (follow-ups y deadlines)
  src/tray.rs                 Ícono en la bandeja del sistema
  src/sample_data.rs          Datos de ejemplo del primer arranque
  migrations/                 Esquema de la base (V1…V5)
  tauri.conf.json             Ventana, identificador, instalador
```

**Para seguir un bug:** pantalla en `src/pages/…` → función en `src/lib/api.ts` → comando en `src-tauri/src/commands/mod.rs` → consulta en `src-tauri/src/repositories/…`.

## Dónde están los datos

`%APPDATA%\com.saucony.marketinghub\`

- `db\app.sqlite3`: la base. Se puede abrir con [DB Browser for SQLite](https://sqlitebrowser.org) (con la app cerrada).
- `backups\`: copias automáticas. `daily_*` se genera una por día al abrir la app y se conservan las últimas N (se configura en Configuración). `pre-import_*` se genera antes de cada importación.

El identificador `com.saucony.marketinghub` es el mismo que el de la versión anterior. Por eso esta versión abre los datos que ya existen sin migrar nada. **No lo cambies**: si cambia, la app arranca con una base vacía en otra carpeta.

## ⚠️ Migraciones de la base

Las migraciones están en `src-tauri/migrations` y se aplican solas al abrir la app (con [refinery](https://github.com/rust-db/refinery)).

- **Nunca edites una migración que ya existe**, ni siquiera un espacio o un salto de línea. refinery guarda un checksum de cada una, y si no coincide la app no abre la base.
- Para cambiar el esquema, creá un archivo nuevo, por ejemplo `V6__agregar_prioridad.sql`. Solo con `ALTER TABLE … ADD COLUMN`, `CREATE TABLE` o `CREATE INDEX`.
- `.gitattributes` fuerza saltos de línea LF en los `.sql`, para que git en Windows no los cambie a CRLF.

## Comportamientos para tener en cuenta

- **Cerrar la ventana no cierra la app**: queda en la bandeja del sistema para seguir mandando notificaciones. Para salir: clic derecho en el ícono → *Salir*.
- **Notificaciones:** se revisan cada 60 segundos. Avisan de follow-ups de hoy o vencidos y de tareas que vencen hoy o mañana. Cada cosa se avisa como mucho una vez por día.
- **Búsqueda:** usa el índice full-text `search_index` (SQLite FTS5), que se mantiene con triggers definidos en las migraciones.
- **Borrar:** las tareas eliminadas y los proyectos y temas archivados van a la Papelera y se pueden restaurar.

## Origen de este código

Este proyecto se reconstruyó a partir de la app compilada (v0.1.0), porque no estaba el código fuente:

- **Idéntico al original:** esquema y migraciones (copiados byte a byte), consultas SQL, nombres y formato de los comandos, textos, estilos, fuentes, logo, ícono y datos de ejemplo.
- **Reescrito siguiendo el original:** las pantallas de React, traducidas del bundle compilado componente por componente.
- **Inferido, porque no se podía ver directamente:** el intervalo de las notificaciones (60 s), el texto exacto del cuerpo de cada notificación, el tamaño inicial de la ventana y algunos detalles internos de la importación de Excel. Si algo de esto se comporta distinto que antes, el origen está en `src-tauri/src/notifications/mod.rs`, `tauri.conf.json` o `src-tauri/src/excel/import.rs`.

Los bugs que tenía la versión original se mantuvieron a propósito, para que esta versión se comporte igual.
