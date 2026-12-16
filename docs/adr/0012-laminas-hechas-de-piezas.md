# 0012. Las ilustraciones están hechas de piezas, no de trazos

**Estado:** aceptada · **Fecha:** 2026-12-16

## Contexto

Las ilustraciones de este libro deben enseñar tanto como el texto. No basta con un dibujo bonito ni con un rótulo al pasar el cursor: el lector debe poder tocar cada componente, abrirlo para ver de qué está hecho, seguir sus relaciones con los demás y averiguar qué ocurriría sin él.

Un SVG normal no sabe qué dibuja. Para el navegador, una caché L1 es un rectángulo.

## Decisión

**Todo dibujo tiene una anatomía**, que es un dato del dominio (`src/domain/anatomia/`):

- **Piezas.** Cada una dice qué es, qué problema obligó a inventarla, qué pasa sin ella y cuáles son sus números, con su clase de verdad y su fuente. La jerarquía está en el identificador: `nucleo/l1d/conjunto-3/via-1` es una vía, dentro de un conjunto, dentro de una caché, dentro de un núcleo.
- **Relaciones.** Un vocabulario cerrado de dieciséis verbos —*entrega datos a*, *necesita a*, *apunta a*, *es dueño de*, *invalida a*…— que se leen desde los dos extremos. Cada relación explica qué viaja por ella.
- **Recorridos.** Caminos narrados por las piezas: «qué le ocurre a una lectura que no encuentra su dato en la L1».

El dibujo es libre. Puede ser un corte de un procesador en SVG, una declaración de C++, una tabla o un volcado hexadecimal: solo tiene que marcar cada elemento con `data-pieza="…"`. Al construir se comprueba que **no hay pieza declarada sin dibujar ni dibujada sin declarar**.

A partir de ahí, un único componente ofrece lo mismo en todas las láminas:

| Gesto | Qué ocurre |
|---|---|
| Señalar o enfocar una pieza | Se ilumina con aquello con lo que se relaciona; el resto se atenúa |
| Elegirla | Ficha completa, con sus números y sus relaciones como enlaces |
| Abrirla | El dibujo se acerca a sus partes; si tiene lámina propia, continúa en ella |
| Seguir una relación | Se recorre hasta la otra pieza, con la explicación del vínculo |
| Quitarla | Se apagan las piezas que la necesitan, directa o indirectamente, y se explica qué se pierde |
| Recorrer | La lámina cuenta un proceso paso a paso |

**Los laboratorios usan el mismo contrato.** Cada motor sabe examinar cualquier elemento de su estado, y como los instantes anteriores se conservan, puede responder a una pregunta que ningún depurador responde bien: *qué paso dejó esta pieza como está*.

**Las láminas se encadenan.** Una pieza puede abrir otra lámina, y cada lámina declara su tamaño real. Juntas forman un único descenso continuo desde un centro de datos hasta un transistor.

**Funciona sin JavaScript y en papel.** La anatomía se escribe entera en el HTML como leyenda numerada; el componente la convierte en instrumento. No se envía dos veces ni necesita React.

## Alternativas descartadas

- **Una biblioteca de diagramas con disposición automática.** Coloca cajas; no explica un procesador. Un buen dibujo técnico se compone a mano.
- **Áreas sensibles sobre una imagen.** Sin jerarquía, sin relaciones, sin teclado y sin lector de pantalla.
- **Una escena 3D.** Vistosa y peor para leer texto, para imprimir y para quien usa teclado.

## Consecuencias

Cada lámina exige escribir mucho: una docena de piezas son una docena de explicaciones con sus fuentes. Es el objetivo. El coste a cambio es nulo en ejecución, porque el dibujo es HTML estático.
