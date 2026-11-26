# CívicaMap Public Client

Cliente React independiente para explorar el catálogo público y administrar
carrito, favoritos y apartados temporales sin iniciar sesión.

## Ejecutar

1. Inicia el backend en `http://localhost:8000`.
2. Desde esta carpeta ejecuta `npm install` y `npm run dev`.
3. Abre `http://localhost:5174`.

La API predeterminada es `http://localhost:8000/api/v1/client`. Para cambiarla,
define `VITE_API_BASE_URL` en un archivo `.env` dentro de esta carpeta.

Los favoritos se guardan en una cookie por 7 días; carrito y apartados duran
hasta cerrar la pestaña. Los apartados son locales y no crean una reservación
en el backend. El contrato actual del catálogo no expone inventario/cupo, así
que se valida disponibilidad y cantidad positiva entera, sin inventar un límite
de existencias.
