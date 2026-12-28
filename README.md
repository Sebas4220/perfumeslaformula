# PERFUMES LA FÓRMULA · Paquete listo para Vercel

## Estructura (raíz directa para Vercel)
- `index.html` — Inicio (Hero, Universos, Dúo/Trío, Test, Destacados)
- `tienda.html` — Tienda directa con buscador, familias, género y drawer de filtros
- `config.js` — URL pública HTTPS de tu PocketBase (`PB_URL`)
- `vercel.json` — Configuración de rutas y caché para Vercel
- `css/` y `js/` — Estilos y lógica modular

## Pasos rápidos
1. Hospeda tu PocketBase en la nube (con HTTPS) y exporta/importa tus colecciones (`store_config`, `fragrances`, `hero_slides`, `sizes`, `bottles`, `orders`).
2. Abre `config.js` y pega tu URL pública HTTPS en `PB_URL` (sin barra `/` al final).
3. Sube esta carpeta a un repositorio en GitHub e impórtalo en Vercel (Framework Preset: `Other`, Build Command vacío, Output Directory `.`).
