# 0016. Un libro con páginas

**Estado:** aceptada · **Fecha:** 2026-12-22

## Contexto

Estratos tiene que leerse como un libro: páginas que se pasan, con su número, su cabecera y sus notas al pie, y las ilustraciones como lo que se toca. Una columna que se desplaza hacia abajo, con una barra arriba y un índice al lado, es una web.

A la vez hay cosas que no se pueden perder: que se lea sin JavaScript, que un lector de pantalla oiga el texto seguido, que un enlace lleve a su apartado, que la letra crezca al 200 % y que se pueda imprimir.

## Decisión

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../diagramas/paginas-oscuro.svg">
  <img src="../diagramas/paginas.svg" alt="Cómo se convierte un capítulo en páginas. El capítulo es una sola tira de texto y dibujos, en orden. El navegador la corta en columnas del tamaño de la pantalla. En un portátil se ven dos páginas y la hoja se dobla al pasar. En un teléfono se ve una, y salen más. Un mismo párrafo, el 12, tiene la misma dirección en todas: almohadilla p12." width="838">
</picture>

**El navegador compone las páginas.** El capítulo es una sola tira de HTML en orden, dentro de un contenedor con columnas de CSS del tamaño de una página. Al ser maquetación del navegador, las páginas salen en el primer dibujo y nada se mueve al cargar. Sin JavaScript se pasan deslizando, con parada en cada una.

**El JavaScript pasa las hojas.** `libro.ts` cuenta cuántas páginas han salido, lleva la tira a la que toca y pone lo que se repite en cada una: cabecera, número y notas al pie. Al pasar, copia las tres o cuatro páginas que se ven y dobla la hoja. La copia lleva solo los bloques de su página, en las mismas columnas, y una prueba comprueba que cada línea cae donde estaba.

**La hoja se curva con cálculo propio.** `#dominio/papel/pasar.ts` da, para cada momento, la posición de unas pocas franjas de papel. La hoja sigue al dedo y, al soltarla, cae como un muelle que no rebota, resuelto con el tiempo que ha pasado de verdad: una máquina lenta pinta menos imágenes, pero no tarda más.

**El texto se justifica solo si el navegador sabe partir palabras.** Chrome trae aparte el diccionario de sílabas del español y a veces no lo tiene. Sin él, al justificar quedan ríos blancos entre las palabras. La página lo prueba con una palabra antes de dibujar el texto: si se parte, justifica; si no, deja el margen derecho irregular.

**La dirección no depende del tamaño de la página.** `#p12` es el bloque 12 del texto, `#p12-340` la letra 340 de ese bloque, para la página que empieza a mitad de él, y `#estados-de-un-proceso` un apartado. Los tres valen igual en un teléfono y en una pantalla grande, donde las páginas son otras.

## Alternativas descartadas

- **Partir el texto en páginas con JavaScript**, como hacen las bibliotecas de libros que se hojean. El texto no aparece hasta que acaba el reparto, cada cambio de letra obliga a repetirlo y sin JavaScript no hay libro.
- **Páginas ya cortadas en el servidor.** Una página del servidor mide lo mismo para todos. En un teléfono habría que hacerla más pequeña hasta no poder leerla.
- **Fotografiar la página y doblar la foto en un lienzo.** La letra se ve borrosa al girar y no hay forma limpia de fotografiar HTML.
- **Marcar los cortes de cada palabra al construir**, con guiones que no se ven (U+00AD). El texto queda igual en todos los navegadores, pero Chrome entrega esas marcas a los lectores de pantalla: en un capítulo las llevaban 1735 nodos del árbol de accesibilidad. También habría que quitarlas de lo que se copia y de lo que se busca.

## Consecuencias

Lo que va en un capítulo tiene que caber en una página o poder partirse entre dos. Nada puede depender de la altura de la ventana ni desplazarse hacia abajo por dentro. Quien pinte algo encima del texto escucha los avisos del libro para recogerlo antes de que se pase la hoja.
