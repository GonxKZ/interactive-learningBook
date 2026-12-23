# El guion de enlazado, dibujado

Una lámina con tres archivos objeto arriba, el guion en medio y el chip debajo: la flash a la izquierda y la SRAM a la derecha. Lo que hay que entender son las dos direcciones de `.data`.

## Las piezas

- `objeto/<archivo>`: un archivo compilado. Existe hasta que se graba la flash, porque se queda en el ordenador. Sus partes son los trozos que aún no se ha llevado nadie.
- `trozo/<archivo>/<seccion>`: la sección de un archivo. Conserva su id toda la vida y cambia de `padre`: del archivo a `flash/…`, `sram/…` o `fuera/…`. Así el banco la mueve sola, y se ve salir del archivo y caer en su sitio. `.ARM.exidx` queda descartada.
- `.data` con `AT > FLASH`: el trozo cae en la flash, que es donde viajan sus bytes. En la SRAM aparece el sitio reservado, vacío.
- `.bss`: el trozo va a la SRAM y solo lleva su tamaño.
- `caja`, `pasos` y `huella` tienen de padre la sección en la que están.
- Cada nombre `apunta` a la sección en la que cae, o a la memoria si no cae en ninguna.

## Cómo se reparte el sitio

Todo se mide en renglones (`--r`, de 24 px o más), y las cuentas van en `geometria.ts`. El dibujo ocupa `--alto-de-dibujo`; si no cabe, se desplaza la lámina entera. Las tiras no se desplazan solas: recortarían el trozo que vuela.

- En estrecho, el ordenador (archivos y guion) se queda pegado arriba, porque de él salen las cosas. Al encender el chip, el guion se aparta con las memorias, y se quedan las tres tareas de `arrancar` arriba y el procesador abajo. Las memorias pasan por debajo, y la lámina se desliza sola hasta lo que acaba de cambiar (`dondeMirar`).
- Desde 28 rem: archivos, guion y procesador a la izquierda; memorias a la derecha.
- Dentro de una memoria, la cabecera de cada sección ocupa un renglón, y sus trozos, uno al lado de otro, otro más. La caja son 2 × 2 casillas. Secciones, trozos y variables son hermanos colocados por renglón: una sección nueva entra con opacidad, y un trozo que fuera hijo suyo no se vería volar.
- El sitio de cada sección se calcula con el programa ya enlazado, así que nada se mueve cuando llega la siguiente.
- Los nombres que usa el arranque son una marca de 0,6 renglones en la dirección que valen. Todos los nombres, con su valor, están en su línea del guion.
- En estrecho, de una dirección se escriben las cuatro últimas cifras. Las que comparten todas están en la cabecera de su memoria.
- Direcciones bajas arriba. No está a escala, y el hueco libre dice cuántos bytes son.

## Qué se ve en cada paso

- Colocar: se marca la orden del guion, el trozo vuela y del guion sale la dirección. Con `.data` salen dos, y sus cabeceras dicen «LMA» y «VMA». Las demás no llevan rótulo, porque tienen una sola.
- Grabar: lo dibujado como plano pasa a tinta, la SRAM se llena de ruido y los archivos dejan su sitio a las tres órdenes de `arrancar`.
- Leer la tabla: las dos palabras van de `flash/vectores` al procesador.
- Copiar: cada partícula sale de donde esté de verdad `datos_en_flash` más su desplazamiento. En `una-tabla-de-mas`, la primera sale de `.rodata`: ahí se ve el fallo.
- Poner a cero y correr: los valores salen del procesador.

## Cómo se cambia el guion

- Con dos historias, un ajuste del banco se aplica a las dos y las iguala. Por eso el guion se cambia en su propia hoja, con un lápiz que abre un campo de texto y usa la acción `cambiar-guion`.
- En `no-cabe` sí sirven los ajustes: el guion entero y el programa.
