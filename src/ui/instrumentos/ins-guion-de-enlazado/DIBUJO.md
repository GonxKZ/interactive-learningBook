# El guion de enlazado, dibujado

Una lámina con tres archivos objeto arriba, el guion en medio y el chip debajo, que son la flash a la izquierda, la SRAM a la derecha y el procesador. Lo que hay que entender son las dos direcciones de `.data`.

## Las piezas

- `objeto/<archivo>`: un archivo compilado. Existe hasta que se graba la flash, porque se queda en el ordenador. Sus partes son los trozos que aún no se ha llevado nadie.
- `trozo/<archivo>/<seccion>`: la sección de un archivo. Conserva su id toda la vida y cambia de `padre`: del archivo a `flash/…`, `sram/…` o `fuera/…`. Así el banco la mueve sola, y se ve salir del archivo y caer en su sitio. `.ARM.exidx` queda descartada.
- `.data` con `AT > FLASH`: el trozo cae en la flash, que es donde viajan sus bytes. En la SRAM aparece el sitio reservado, vacío.
- `.bss`: el trozo va a la SRAM y solo lleva su tamaño.
- `caja`, `pasos` y `huella` tienen de padre la sección en la que están.
- Cada nombre `apunta` a la sección en la que cae, o a la memoria si no cae en ninguna.

## Cómo se reparte el sitio

Todo se mide en renglones (`--r`, de 24 px o más), y las cuentas van en `geometria.ts`. El dibujo mide `--alto-de-dibujo` en todos los pasos y cabe entero en la página. El guion se lleva el alto que sobra y se desliza por dentro. Nada se queda pegado encima de lo demás.

- Desde 28 rem, los archivos y el guion van a la izquierda y el chip a la derecha. Cada sección tiene su cabecera en un renglón y sus trozos debajo.
- En un teléfono, el chip va abajo. Lo de dentro de una sección va al lado de su cabecera, un trozo lleva solo la inicial de su archivo, que está en negrita en la lista de arriba, y el procesador se mete en el hueco que deja la flash.
- Con dos historias en una página de portátil, cada lámina tiene unos 215 px de ancho. Se coloca como en un teléfono, y lo que no cabe a lo ancho ocupa más renglones: los nombres que valen lo mismo van uno debajo de otro, y `.bss` es algo más alta para que quepa «no se puede saber». En el procesador también se escriben solo las cuatro últimas cifras.
- `geometria.ts` calcula las tres maneras de colocar (`alto`, `corto` y `estrecho`) y la hoja de estilos elige una. Así el dibujo sale bien en papel y antes de que el banco despierte.
- La lámina entera solo se desliza si la página es muy baja (320 × 568 con dos historias), si cada historia tiene menos de 13 rem de ancho o si la letra es muy grande. Entonces va sola hasta lo que acaba de cambiar (`dondeMirar`). Cada anchura tiene su propio alto mínimo (`--enlazado-cabe`, `--enlazado-cabe-ancho` y `--enlazado-caben-dos`), que es lo que ocupa el momento que más pide. Si cambia el dibujo, hay que volver a medirlo.
- La pieza de una sección es su cabecera. Lo de dentro son otras piezas y van a su lado, no encima. La caja son 2 × 2 casillas.
- El sitio de cada sección se calcula con el programa ya enlazado, así que nada se mueve cuando llega la siguiente.
- Los nombres que usa el arranque son una marca en la dirección que valen, y los que valen lo mismo comparten marca. Todos los nombres, con su valor, están en su línea del guion.
- En estrecho, de una dirección se escriben las cuatro últimas cifras. Las que comparten todas están en la cabecera de su memoria.
- Direcciones bajas arriba. No está a escala, y el hueco libre dice cuántos bytes son.

## Qué se ve en cada paso

- Colocar: se marca la orden del guion, el trozo vuela y del guion sale la dirección. Con `.data` salen dos, y sus cabeceras dicen «LMA» y «VMA». Las demás no llevan rótulo, porque tienen una sola.
- Grabar: lo dibujado como plano pasa a tinta, la SRAM se llena de ruido y los archivos dejan su sitio a las tres órdenes de `arrancar`.
- Leer la tabla: las dos palabras van de `flash/vectores` al procesador.
- Copiar: cada partícula sale de donde esté de verdad `datos_en_flash` más su desplazamiento. En `una-tabla-de-mas`, la primera sale de `.rodata`: ahí se ve el fallo.
- Poner a cero y correr: los valores salen del procesador.

## Cómo se cambia el guion

- Con dos historias, un ajuste del banco se aplica a las dos y las iguala. Por eso el guion se cambia en su propia hoja, con un botón, «Cambiar», que abre un campo de texto y usa la acción `cambiar-guion`.
- En `no-cabe` sí sirven los ajustes: el guion entero y el programa.
