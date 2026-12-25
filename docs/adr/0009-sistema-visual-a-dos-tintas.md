# 0009. Un sistema visual a dos tintas

**Estado:** aceptada · **Fecha:** 2026-12-16

## Contexto

Es un libro de lectura larga y, a la vez, un conjunto de instrumentos. Necesita la calma de una página impresa y la precisión de un panel de medida, en claro y en oscuro, y que ningún significado dependa solo del color.

## Decisión

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../diagramas/cinco-lineas-oscuro.svg">
  <img src="../diagramas/cinco-lineas.svg" alt="Las cinco clases de verdad del libro, cada una con su tipo de línea. Norma, línea continua y gruesa: lo exige un documento. Implementación, línea continua y fina: así lo hace este programa, en esta versión. ABI, línea de trazo y punto: lo acuerdan dos piezas para entenderse. Observación medida, línea graduada, como una regla: ocurrió aquí, al ejecutarlo. Ilustración, línea discontinua: es un modelo más sencillo que lo real." width="838">
</picture>

**Dos tintas.** Los buenos libros técnicos se imprimían con negro y una sola tinta más. Cada volumen tiene la suya; dentro de un volumen no hay más colores. Los ocho tonos comparten luminosidad y croma en `OKLCH`, de modo que ninguno pesa más que otro.

**Tramas, no colores, para las capas.** El libro trata de estratos superpuestos, así que los volúmenes se distinguen como los materiales en un corte técnico: por su trama. La trama funciona en blanco y negro, en papel y para quien no distingue los colores.

**El corte.** El elemento que identifica al libro es una sección de la informática: ocho estratos de abajo arriba y, dentro de cada uno, sus hitos situados en el año en que ocurrieron. La portada lo muestra entero; cada capítulo lleva al margen un *testigo*, la versión estrecha, que indica en qué capa se está.

**Cinco tipos de línea para cinco clases de verdad.** El dibujo técnico da significado a cada tipo de línea. Aquí también, siempre junto a su nombre escrito:

| Categoría | Línea |
|---|---|
| Norma o especificación | Continua gruesa |
| Implementación | Continua fina |
| ABI | De trazo y punto, la que marca un eje entre dos piezas |
| Observación medida | Graduada, como una regla |
| Ilustración simplificada | Discontinua |

**Tres tipografías**, todas con licencia OFL y servidas desde el propio sitio:

- *Charis*, para leer. Desciende de *Charter*, que Matthew Carter dibujó en 1987 economizando puntos de contorno porque tenía que caber en la memoria de las impresoras láser.
- *Archivo*, de anchura variable, para la interfaz.
- *Iosevka*, estrecha y sin ambigüedades entre `0O` ni `1lI`, para código, direcciones y volcados. Sin ligaduras.

## Alternativas descartadas

- **Un color por concepto.** Con ocho volúmenes, cinco categorías y doce laboratorios acaba siendo un muestrario.
- **Tarjetas con sombra para agrupar.** La separación la dan el espacio, las líneas y la trama.

## Consecuencias

Los laboratorios deben expresar sus estados con trama, forma y texto además de con tinta. Es más trabajo que usar un semáforo y por eso se entienden mejor.
