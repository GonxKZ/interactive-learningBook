# Cómo se dibuja `ins-tabla-de-genericos`

Siete renglones, uno por lenguaje, y tres paradas. Los dos tipos son dos etiquetas de papel, y lo que se mira es hasta dónde llegan pegadas.

## De izquierda a derecha

1. **El nombre** del lenguaje. Debajo se dice si alguien comprueba la pila antes de usarla.
2. **Se escribe.** Las dos etiquetas, con el nombre que tiene cada tipo en ese lenguaje. La primera va a tinta llena y la segunda, en hueco, para distinguirlas sin leerlas.
3. **El código.** Cada función es una hoja con renglones. Si hay dos, cada una lleva su etiqueta. En C#, la de una clase pone «clase», porque vale para todas. Si hay una, ocupa el sitio de las dos.
4. **En marcha.** Las dos pilas, con sus datos. La etiqueta solo sigue en las que saben de qué son. En Python cuelga torcida y con el borde a trazos, porque es una nota que nadie comprueba.

## Qué se mueve

- Cada parada sale de la anterior.
- Donde los tipos se borran, las etiquetas llegan con la hoja, se sueltan y caen dando vueltas.
- El texto «nueve» entra por la derecha. Donde el compilador lo para, se queda bajo el nombre y una raya lo tacha. Donde pasa, se queda dentro de la pila de números, como un dato más.
- Al sumarle 1 cambia lo que pone en él, `nueve1` en JavaScript y «error» en Python, que es un `TypeError`.

## Lo que toca el lector

Cada renglón, cada parada y la palabra «nueve» tienen su nota. En «A tu aire» se eligen los dos tipos y se ve qué renglones pasan de dos hojas a una.

## Lo que cambia con el ancho

En un teléfono los renglones se juntan y la columna del nombre se estrecha. Con la letra al doble, el nombre va encima de las tres paradas.

## Lo que no se dibuja

- C# no se ha ejecutado aquí. Se dice en la nota de su renglón y en lo que omite el instrumento.
- Las hojas no llevan instrucciones de verdad. Las que genera el compilador están en los Rayos X del capítulo.
