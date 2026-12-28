# PERFUMES LA FÓRMULA · Web Producción (GitHub + Vercel)

## Configuración incluida
- **Tipografía única:** `Montserrat` estrictamente en `300` (Light) y `700` (Bold) en toda la web y panel administrativo.
- **Backend conectado (`config.js`):** `https://t7c2swnuri0flye.pwz5.pbcloud.app`
- **Rutas limpias (`vercel.json`):** `/` (Inicio), `/tienda` (Catálogo), `/admin` (Panel Administrativo y Reportes).

## Despliegue rápido en GitHub + Vercel
```bash
git init
git add .
git commit -m "Lanzamiento Perfumes La Formula v6.1"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/perfumes-la-formula-web.git
git push -u origin main
```
Luego importa el repositorio en **vercel.com** con **Framework Preset: `Other`** (Build Command vacío, Output Directory `.`) y pulsa **Deploy**.
