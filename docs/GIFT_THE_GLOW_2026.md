# GIFT THE GLOW — Christmas Edition

**LUZELA-XMAS-2026** · Una para ti. Otra para alguien especial.

Promoción válida hasta el 7 de enero de 2027 o hasta agotar existencias.

## Operación

- Base editorial V4 en `3e1b5e7`. La versión de producción verificada antes de la campaña es `abd2a31`. La rama de trabajo es `feat/luzela-gift-the-glow-2026`.
- La configuración comercial está en [christmas.ts](../src/lib/catalog/christmas.ts). El intervalo de Cancún empieza el 14 de diciembre de 2026 a medianoche y termina justo antes de `2027-01-08T00:00:00-05:00`.
- El interruptor es la clave privada `luzela_xmas_2026_enabled` de la tabla existente `app_settings`. Solo el booleano JSON `true` habilita la oferta en el servidor comercial. La ausencia de la clave, el valor `false` y los errores de consulta mantienen la tienda regular. **Para apagarla, establecer el valor en false**. Los nuevos intentos de checkout y de cobro vuelven a leer el interruptor. La página abierta consulta los cambios al volver a la pestaña y cada minuto. El cierre por fecha también tiene temporizador. No se cambió esta tabla en producción.
- El Preview sin credenciales conserva el modo visual de V4. Permite navegar al carrito y revisar cantidades, totales y códigos con el catálogo de referencia. Impide crear pedidos o pagar. La variable de Preview `LUZELA_XMAS_PREVIEW=off` permite revisar V4 sin promoción. El servidor de producción nunca sustituye el inventario por ese catálogo.
- Cada paquete utiliza la variante comercial `LUZ-SUMMER-2X` y descuenta dos unidades físicas de `LUZ-SPF50-IND` al confirmarse el pago. El cupo por operación es el menor entre diez paquetes y la mitad entera de las existencias compartidas. Si quedan menos de dos envases, desaparece la oferta. Las ventas y los ajustes de inventario de la tienda también apagan el interruptor al detectar agotamiento.
- El catálogo se conserva. Una unidad cuesta $459 MXN. Dos individuales suman $918 MXN y el 2X regular cuesta $769 MXN. Para el dúo navideño, el pedido registra $918 de referencia, $459 de descuento y $459 de cobro por paquete. El envío a México está incluido. Se valida el país y el formato del código postal. La tarifa real de la guía, la cobertura logística específica y el tratamiento fiscal requieren confirmación comercial antes de activar.
- El pedido, el artículo y la sesión registran el identificador en `metadata.campaign_id`. Se conservan las UTM y el origen del colaborador. No hay comisión ni descuento adicional por el dúo. CHAVOLIN10 mantiene sus reglas en artículos elegibles.
- Mercado Pago vuelve a comprobar disponibilidad, importe y vigencia antes del cobro. El checkout pendiente no reserva existencias. Los pagos ya enviados siguen su conciliación normal, incluso si el webhook llega tras el cierre. La función existente `confirm_paid_order` mueve inventario una sola vez. El evento de compra se deduplica por pedido.
- La imagen del envase procede de `public/luzela/bottle.webp`. Solo el fondo decorativo se generó para esta propuesta. No se identificaron artes navideños originales del propietario. La aprobación del arte y de la tarjeta social está pendiente.

## Adquisición y medición

Enlaces preparados para usar tras la activación, sin gasto ni publicación de anuncios. Se puede agregar `&utm_content=duo_aqua` o el identificador de cada creatividad.

- [Instagram Ads](https://www.luzela.mx/?utm_source=instagram&utm_medium=paid_social&utm_campaign=gift_the_glow_2026)
- [Facebook Ads](https://www.luzela.mx/?utm_source=facebook&utm_medium=paid_social&utm_campaign=gift_the_glow_2026)
- [WhatsApp](https://www.luzela.mx/?utm_source=whatsapp&utm_medium=direct_message&utm_campaign=gift_the_glow_2026)
- [Instagram orgánico](https://www.luzela.mx/?utm_source=instagram&utm_medium=organic_social&utm_campaign=gift_the_glow_2026)

El filtro de administración está en `/admin/analytics/funnel?campaign=LUZELA-XMAS-2026`. Cuenta sesiones con actividad de campaña, compras por orden y conversión por sesión. Solo incluye producción y excluye QA. Mantiene el inicio original de medición. El Pixel depende de la configuración y del consentimiento. No se encontró un ID de Pixel configurado en el proyecto ni una implementación de Conversions API.

## Validación y reversión

Ejecutar sin secretos comerciales en una copia aislada. Usar `npm run lint`, `npx tsc --noEmit`, `npm test` y `npm run build`. Para las capturas, iniciar `VERCEL_ENV=preview npm run start -- --hostname 127.0.0.1 --port 3271` y ejecutar `npx playwright test -c playwright.christmas.config.ts`. Las capturas se guardan en `docs/qa/christmas-2026`.

La fecha de cierre o el interruptor restauran V4 y sus metadatos. Se puede volver al commit base sin cambiar el catálogo ni migrar el historial de pedidos. La aprobación humana de producción sigue pendiente.
