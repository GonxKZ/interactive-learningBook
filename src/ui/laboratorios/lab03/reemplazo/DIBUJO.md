# Cómo se dibuja `lab03/reemplazo`

Es una lámina de papel que cabe en la página del libro. Arriba está el disco, abajo la memoria, y en medio la historia, que se lee de arriba abajo como un pentagrama puesto de pie.

## La idea

**Cada página es un hilo que sale de su carrete, en el disco, y baja con el tiempo.** Cada petición es un nudo en el hilo de su página. Mientras la página está en la memoria, sobre el hilo va pegada una tira de papel, y donde la echan la tira se corta y queda el hilo solo. Como el tiempo baja, las tiras que cruzan el renglón de ahora son justo las páginas que hay en los marcos de abajo.

**Cada política es una manera de mirar ese dibujo**, y en el renglón de ahora se ve lo que mide para elegir, con la que sale en el color de los datos:

- **FIFO** mide cuánto hace que empezó cada tira.
- **LRU** mide cuánto hace del último nudo.
- **La óptima** mide cuánto falta para el siguiente, que está a lápiz porque aún no ha llegado.
- **El conjunto de trabajo** pone un papel vegetal sobre las últimas peticiones: la tira que no tiene ningún nudo debajo se acaba.
- **El reloj** no mide nada: mira los bits de uso de los marcos, uno a uno, con la aguja.

La anomalía de Belady y la hiperpaginación se ven de lejos: tiras largas a un lado y papelitos al otro.

## Qué hay en la lámina

| Pieza | Cómo se ve |
|---|---|
| `politica` | El nombre y, en una frase, a quién echa. |
| `cuentas` | Los fallos de cuántas peticiones, un taco por cada espera al disco y el tiempo. Si no se guardan las páginas escritas, cuántas escrituras se han perdido. |
| `proceso-a` y `/conjunto-de-trabajo` | El nombre encima de sus carretes y las páginas que ha usado hace poco. Suspendido, el nombre va tachado. |
| `disco` y `disco/a-1` | Los carretes. Si a la copia le falta lo último que se escribió, lleva una raya a lápiz por cada escritura; si la ha perdido, el carrete va tachado. Mientras el disco no tenga ninguna copia, es de puntos. |
| `proceso-a/peticion-3` | Un renglón: qué se pide y su nudo. Con arandela si falló, cuadrado si escribe, a lápiz si está por llegar. |
| `peticion` | Lo que se está atendiendo cuando la escena va paso a paso. |
| `memoria`, `memoria/marco-0` | Los marcos, con la página que hay en cada uno. |
| `…/bit-de-uso`, `…/bit-de-modificada` | Escritos dentro de su marco, solo cuando a la política le importan. |
| `manecilla` | La aguja, debajo del marco al que le toca. Una línea la devuelve del último al primero. |

El rayado de una tira empieza en la petición que escribió en la página y acaba cuando se guarda.

## Qué se toca

Todo abre su nota. Además, en `libre`:

- Tocar un carrete pide esa página.
- Se eligen la política, los marcos, la ventana, si se guardan las páginas escritas y la lista de peticiones, escrita como en los libros: `1,2w,3`.
- Con varios procesos, se puede parar uno y volver a ponerlo en marcha.

## Según el sitio

- **Más de seis páginas**: los carretes van en dos alturas, para que no se junten los números.
- **Más de veinte peticiones**: encima sale la historia entera en miniatura, con una raya en el ahora.
- **Más de seis marcos**: van en dos filas.
- **Hasta 13 rem** (letra al 200 % en un teléfono): el disco y la memoria dejan de estar fijos y se recorre todo.

Si no cabe a lo alto, se recorre la historia entre el disco, que se queda arriba, y la memoria, que se queda abajo. Se va sola al ahora y deja a la vista las tres peticiones siguientes. En papel sale entera.
