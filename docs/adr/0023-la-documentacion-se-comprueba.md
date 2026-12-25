# 0023. La documentación se dibuja y se comprueba con el código

**Estado:** aceptada · **Fecha:** 2026-12-24

## Contexto

Las guías se escribieron al principio, y el proyecto siguió sin ellas. Al revisarlas en diciembre había órdenes que ya no existían, archivos que habían cambiado de nombre y un aviso, dentro del propio programa, que mandaba usar una orden que nunca se llegó a escribir. No tenían ni un dibujo, en un proyecto que consiste en explicar cosas dibujándolas.

## Decisión

`pruebas/documentacion/` lee todos los documentos y falla si un enlace no lleva a ningún sitio, si un archivo o una orden que se nombran no existen, si un número no está escrito como en el libro o si un diagrama se ha quedado viejo.

Los diagramas son código, en `herramientas/diagramas/dibujos/`. Cada uno dice qué cajas hay, qué se lee en ellas y qué flechas las unen, y el programa las dibuja con la letra y los colores del libro, en claro y en oscuro. Mide las letras de verdad, y si un texto no cabe, dos cajas se pisan o una flecha cruza un rótulo, no genera nada y dice dónde está el problema.

Las animaciones de la portada las graba otro programa (`herramientas/capturas/`) que abre el libro construido y lo usa. Cuando el libro cambia, se vuelven a grabar con una orden. Quien tenga pedido menos movimiento ve una imagen quieta.

## Alternativas descartadas

- **Mermaid.** GitHub lo dibuja solo, pero coloca las cajas donde le parece, con otra letra y otros colores. Sirve para un esquema rápido, y aquí se quería que cada dibujo contara una cosa bien.
- **Un programa de dibujo.** Los diagramas salen como uno quiera, hasta que hay que cambiarlos y no aparece el original.
- **Capturas hechas a mano.** Enseñan el libro del día en que se hicieron.

## Consecuencias

Cambiar de sitio un archivo que se nombra en una guía rompe una prueba, y hay que arreglar la guía en el mismo cambio. Es lo que se buscaba.
