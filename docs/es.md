# Vandebron

Contrato de electricidad dinámico: precios por hora de tu contrato Vandebron.

## Instalación

En Gladys, abre **Integraciones**, luego la tienda de integraciones externas, busca **Vandebron** y haz clic en **Instalar**. Espera a que arranque el contenedor.

## Configuración

Vandebron no publica una API abierta. La integración lee el precio horario de mercado (day-ahead) en la API pública de EnergyZero (sin cuenta ni clave, solo Países Bajos) y calcula tu precio: `(precio de mercado + margen + impuesto energético) × (1 + IVA)`. En la pestaña **Configuración**, introduce el margen del proveedor, el impuesto energético y el IVA de tu contrato (EUR/kWh sin IVA), el umbral de precio bajo y el intervalo de actualización. El botón **Probar el servicio de precios** comprueba la conexión. Verifica los importes con tu contrato: son estimaciones, no tu factura.

## Uso

El dispositivo **Vandebron dynamic electricity** ofrece tres sensores con historial: precio actual, precio de la próxima hora y media de las próximas 24 horas.

## Escenas y paneles

- Disparador **Precio bajo el umbral**: se activa una vez cuando el precio actual baja de tu umbral (variables `price` y `threshold`). Útil para la lavadora o cargar el coche.
- Acción **Obtener un precio horario**: devuelve el precio de una próxima hora y si es el más barato de las próximas 24 horas.
- Acción **Actualizar los precios**: vuelve a leer los precios ahora.
- Widget **Precios de electricidad**: precio actual y siguiente, gráfico de 24 horas, horas más barata y más cara (UTC), botón de actualización.

## Ayuda

¿Una pregunta o un problema? Pregunta en el [foro de la comunidad Gladys](https://community.gladysassistant.com) o abre una incidencia en el [repositorio de GitHub](https://github.com/gboulvin/gladys-vandebron/issues).
