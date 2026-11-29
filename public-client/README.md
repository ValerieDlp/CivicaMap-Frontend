# CívicaMap Public Client

Cliente React independiente para explorar el catálogo público y administrar
carrito, favoritos y apartados temporales sin iniciar sesión. Al iniciar sesión,
los favoritos y apartados temporales se sincronizan con la cuenta; el carrito se
mantiene en la pestaña hasta confirmar un pedido.

## Ejecutar

1. Inicia el backend en `http://localhost:8000`.
2. Desde esta carpeta ejecuta `npm install` y `npm run dev`.
3. Abre `http://localhost:5174`.

La API predeterminada es `http://localhost:8000/api/v1/client`. Para cambiarla,
define `VITE_API_BASE_URL` en un archivo `.env` dentro de esta carpeta.

Los favoritos se guardan en una cookie por 7 días; carrito y apartados duran
hasta cerrar la pestaña. Los apartados son locales y no crean una reservación
en el backend. Las cuentas autenticadas pueden revisar pedidos, crear apartados
persistentes y registrar reservaciones desde el panel. Los pedidos pendientes
pueden pagarse desde la vista de pedidos; el historial está disponible en
`/mis-pagos`. En modo sandbox, los escenarios de pago no realizan cargos reales.
Las sesiones usan un token Bearer guardado en `sessionStorage`.
