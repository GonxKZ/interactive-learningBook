# 0022. Lo que no ha cambiado no se vuelve a leer

**Estado:** aceptada · **Fecha:** 2026-12-24

## Contexto

Para decir algo de un capítulo, `pnpm contenido:comprobar` tiene que haber leído los demás: qué palabras explica cada uno, qué cita y adónde enlaza. Son casi trescientos, leerlos es lo que más cuesta, y de una vez a la siguiente suele haber cambiado uno.

## Decisión

Lo que sale de leer un capítulo se guarda en `.cache/contenido`. El nombre del archivo es una huella de todo lo que decide su contenido: el texto del capítulo y el programa que lo lee, con sus dependencias. Si cambia una coma, o una línea de ese programa, la huella es otra y se vuelve a leer. Nunca hay que preguntarse si lo guardado sigue valiendo.

Varias copias del proyecto pueden compartir la carpeta si se dice cuál es en `ESTRATOS_CACHE`. Borrarla no pierde nada.

## Alternativas descartadas

- **Mirar la fecha de los archivos.** Cambiar de rama las cambia todas, y un archivo antiguo puede llegar con fecha nueva.
- **Guardar también el resultado de las comprobaciones.** Lo que se dice de un capítulo depende de los demás: si uno deja de explicar una palabra, el fallo aparece en otro que no se ha tocado.

## Consecuencias

La primera vez se tarda lo mismo que antes. Después, con un capítulo cambiado, la orden pasó de 81 a 26 segundos de procesador, y dice exactamente lo mismo. La carpeta ocupa sitio, y por eso de cada capítulo se guardan como mucho las doce últimas lecturas.
