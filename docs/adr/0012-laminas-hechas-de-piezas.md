# 0012. Cada ilustración está hecha de piezas

**Estado:** aceptada, y ampliada por el [ADR 0017](0017-laminas-que-se-levantan.md) · **Fecha:** 2026-12-16

## Contexto

Las ilustraciones de este libro tienen que enseñar tanto como el texto. El lector debe poder tocar cada componente, abrirlo para ver de qué está hecho, seguir sus relaciones con los demás y averiguar qué ocurriría sin él.

Un SVG normal no sabe qué dibuja. Para el navegador, una caché L1 es un rectángulo.

## Decisión

**Todo dibujo tiene una anatomía**, que es un dato del dominio (`src/domain/anatomia/`):

- Piezas. Cada una dice qué es, qué problema obligó a inventarla, qué pasa sin ella y cuáles son sus números, con su categoría de verdad y su fuente. Tiene un nombre estable y declara cuál es su `padre`: una vía está dentro de un conjunto, que está dentro de una caché, que está dentro de un núcleo. El nombre no dice dónde está la pieza, así que puede cambiar de sitio y seguir siendo la misma.
- Familias. Una caché tiene 64 conjuntos iguales. Escribir 64 fichas no enseña nada, y dibujar uno solo engaña. Una pieza puede representar a una familia: se escribe una ficha y se dice cuántas hay y en qué se distinguen.
- Relaciones. Un vocabulario cerrado de dieciséis verbos (*entrega datos a*, *necesita a*, *apunta a*, *es dueño de*, *invalida a*…) que se leen desde los dos extremos. Cada relación explica qué viaja por ella. Cuando una disciplina tiene un nombre más preciso, como *synchronizes-with* en un modelo de memoria, se añade como **matiz** de uno de los dieciséis. Una relación puede terminar en una pieza de otra lámina.
- Recorridos. Caminos narrados por las piezas: «qué le ocurre a una lectura que no encuentra su dato en la L1».

El dibujo es libre. Puede ser un corte de un procesador en SVG, una declaración de C++, una tabla o un volcado hexadecimal: solo tiene que marcar cada elemento con `data-pieza="…"`. Al construir se comprueba que **no hay pieza declarada sin dibujar ni dibujada sin declarar**, y `defectosDeAnatomia` rechaza las láminas a medias: piezas sin explicar, piezas sueltas, relaciones que no dicen nada o dibujos sin un solo recorrido.

A partir de ahí, un único componente ofrece lo mismo en todas las láminas:

| Gesto | Qué ocurre |
|---|---|
| Señalar o enfocar una pieza | Se ilumina con aquello con lo que se relaciona; el resto se atenúa |
| Elegirla | Ficha completa, con sus números y sus relaciones como enlaces |
| Abrirla | El dibujo se acerca a sus partes; si tiene lámina propia, continúa en ella |
| Seguir una relación | Se recorre hasta la otra pieza, con la explicación del vínculo |
| Quitarla | Se apagan las piezas que la necesitan, directa o indirectamente, y se explica qué se pierde |
| Recorrer | La lámina cuenta un proceso paso a paso |

**Quitar entiende de repuestos.** Al líder de un grupo de cinco réplicas no lo tumba perder una: necesita tres. Las relaciones de *necesita* pueden llevar un **quórum**, que dice cuántas piezas de un grupo tienen que seguir en pie. Sin quórum, la pieza es imprescindible.

**Los laboratorios comparten la misma ficha.** Las piezas de una lámina y las de una simulación heredan de `FichaDePieza`, y las dos pueden abrir una lámina, enlazar un término o citar una fuente. Como los instantes anteriores de una simulación se conservan, allí además se puede preguntar qué paso dejó cada pieza como está.

**Las láminas se encadenan.** Una pieza puede abrir otra lámina, y cada lámina declara su tamaño real. Juntas forman un descenso desde un centro de datos hasta un transistor. `defectosDeLaminas` comprueba que cada paso lleva a una lámina que existe, que no es mayor que la anterior y que nunca se acaba donde se empezó. A una lámina se puede llegar desde varias: una línea de caché aparece en muchos sitios. Al volver, el lector vuelve a aquella de la que venía.

**Funciona sin JavaScript y en papel.** La anatomía se escribe entera en el HTML como leyenda numerada; el componente la convierte en instrumento. No se envía dos veces ni necesita React.

## Alternativas descartadas

- Una biblioteca de diagramas con disposición automática. Coloca cajas, pero no explica un procesador. Un buen dibujo técnico se compone a mano.
- Áreas sensibles sobre una imagen. Sin jerarquía, sin relaciones, sin teclado y sin lector de pantalla.
- Una escena 3D en lugar del dibujo. Vistosa, y peor para leer texto, para imprimir y para quien usa teclado. El ADR 0017 encontró después la manera de tener las dos cosas.
- La jerarquía en el nombre (`nucleo/l1d/conjunto-3`). Fue la primera versión. En cuanto una pieza cambia de contenedor cambia también de nombre, y con él se pierde su historia.

## Consecuencias

Cada lámina exige escribir mucho: una docena de piezas son una docena de explicaciones con sus fuentes. Es el objetivo.

En ejecución el coste crece con el número de piezas y de relaciones. El índice se prepara una vez y después cada consulta toca solo lo que cambia: quitar una pieza de la que dependen otras 16 384 tarda menos de 50 ms, y una prueba lo vigila.
