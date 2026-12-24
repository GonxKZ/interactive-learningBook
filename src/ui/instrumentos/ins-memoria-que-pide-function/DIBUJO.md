# Cómo se dibuja `ins-memoria-que-pide-function`

Una lambda es un objeto con unos bytes, y la caja en la que se guarda tiene un hueco con otros. Todo el dibujo está a la misma escala y con el byte 0 en el mismo filo, para que «no cabe» se vea antes de leerlo.

## De arriba abajo

1. **La sentencia**, con los corchetes tal como se escribirían. Con `std::function_ref` son dos, porque la lambda tiene que tener nombre: si no, desaparece en el punto y coma y la caja se queda con una dirección que ya no vale.
2. **La tira**, que es la lambda. Cada captura ocupa su sitio, con su letra y su tipo, y el relleno se ve rayado.
3. **La caja**, con su hueco recortado y las direcciones de sus funciones. Lo que mide no cambia nunca.
4. **El montón**, vacío hasta que hace falta.
5. **Las preguntas** que hace la biblioteca, con la respuesta y el porqué en dos palabras. Se contestan todas al compilar, así que el orden es el que mejor se sigue, y no el suyo. Al lado, las peticiones de memoria.

## Qué se mueve

- Al preguntar si cabe, los dos filos del hueco suben hasta la tira. Lo que queda fuera se subraya.
- Al guardarla, la tira baja al hueco y pasa a colgar de él, así que tocar la caja y tocar lo que lleva dentro son cosas distintas. Si no puede quedarse, pasa por detrás de la caja hasta el montón, y en el hueco aparece un punto con un hilo que baja hasta ella. En el sitio del que salió queda su silueta.
- Con `std::function_ref` la tira no se mueve, y el hilo sube.
- Si la caja no la acepta, el compilador estampa su sello en el hueco.

## Lo que toca el lector

En «A tu aire» hay un cajón con seis tipos: se toca uno y se añade a la tira. Con la lambda ya guardada, cada cambio enseña al momento dónde queda, así que se puede ir probando hasta dar con la más grande que `std::function` guarda dentro.

## Lo que cambia con el ancho

A media página la regla llega hasta 32 bytes cuando hay algún `int`, porque con 40 sería más estrecho que un dedo. Las peticiones van entonces en su propio renglón. Con la letra al doble, los tipos y los rótulos de la caja se leen en sus notas, y la tira es más baja.
