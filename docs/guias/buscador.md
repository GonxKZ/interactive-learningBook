# El buscador

El buscador contesta mientras el lector escribe. Tiene dos fuentes. La primera es un índice pequeño de las
cosas con nombre del libro: términos, capítulos, apartados, láminas y sus piezas, disecciones, laboratorios
con sus mesas y escenas, instrumentos con sus escenas, fórmulas, secuencias, rayos X, mitos, hitos, temas,
rutas, colecciones y obras. Ese índice
cabe en la memoria del navegador y responde en el acto. La segunda es el texto completo de las páginas, que
indexa Pagefind y llega después.

Esta guía cuenta cómo se arma el índice de nombres, cómo se ordenan los resultados y cómo se mide.

## Qué entra en el índice de nombres

`nombrarLibro` (`src/application/busqueda/nombrados.ts`) recorre el libro y anota cada cosa con su título y
su contexto, tal como los da el rotulador (`crearRotulador`), y con tres listas más:

- otros nombres: el nombre inglés y las variantes de un término, la etiqueta «2·8» de un capítulo,
  «lab03» y «Laboratorio 3», «Mito 8»;
- datos que no son su nombre pero ayudan a encontrarla: autores y años de una obra, el año de un hito;
- los términos que explica, si es un capítulo o un apartado.

Se quedan fuera los capítulos sin escribir, las copias de una obra, los documentos de origen y lo que va
incrustado en un capítulo (programas, mediciones, predicciones, ejercicios): sus títulos solo se entienden en
su sitio y los encuentra el texto completo. Una colección sale solo si tiene alguna obra publicada.

Las mesas y las escenas están en la página de su laboratorio o de su instrumento, como una pieza en la de su
lámina. Una mesa es `laboratorio:lab02#cache`; una escena, `laboratorio:lab02#cache/cuatro-recorridos`, con
el nombre con que la cita un capítulo, o `instrumento:ins-semaforo#dos-hilos`. Su contexto dice dónde están:
«Mesa de «La CPU por dentro»», «Escena de «La caché»». El contenido no trae las escenas, así que
`nombrarLibro` las recibe aparte; `escenasDelRegistro` las saca del registro de laboratorios. No salen la
mesa de un laboratorio que solo tiene una, porque es el propio laboratorio, ni la escena `libre`, que tienen
todas las mesas y se abre desde la suya.

## Cómo viaja

El índice va en tres partes (`formato.ts`), por orden de urgencia, y se busca con las que hayan llegado:

1. términos, capítulos, láminas, disecciones, laboratorios con sus mesas y escenas, instrumentos, fórmulas,
   secuencias, rayos X, mitos e historia;
2. apartados y piezas de las láminas, que son muchos y cuelgan de la primera parte;
3. las obras de la biblioteca.

Cada parte usa las palabras y las entradas de las anteriores, así que se leen en ese orden. Con un libro del
tamaño del terminado (19.937 cosas con nombre), pesan esto comprimidas:

| | brotli | gzip |
|---|---|---|
| Parte 1, con la que ya se puede buscar | 53,5 KB | 64,3 KB |
| Partes 1 y 2 | 146,6 KB | 172,5 KB |
| Las tres | 200,4 KB | 238,9 KB |

Cada palabra del libro se guarda una vez y un nombre es la lista de sus números, sus fichas (`fichas.ts`). Así
ocupa menos y el navegador no tiene que partir en palabras veinte mil nombres cada vez que se abre el
buscador. No se escribe lo que se puede calcular: el identificador que sale del título, el contexto que
nombra lo que contiene a la entrada («Pieza de «La TLB por dentro»»), la mayúscula del principio de un título.
Si algo del archivo no cuadra, `leerIndice` se para y dice qué es.

## Cómo se ordena

`crearMotor` (`motor.ts`) compara palabras sin tildes y en minúsculas, con «C++» como «cpp» y «SwissTable»
también como «swiss» y «table». Cada palabra de la consulta busca las del libro que pueden ser
ella: igual, con otra terminación («líneas» y «línea»), empezada, partida en dos («lockfree»), abreviada
(«vtable» por «virtual table») o con una errata. Las erratas se buscan solo si lo escrito no es ninguna
palabra del libro ni el principio de ninguna. El inglés británico se compara como el americano: «behaviour»
encuentra «behavior» y «graph colouring», «graph coloring».

Los resultados siguen tres reglas, en este orden:

1. Lo que se llama así gana a lo que lo menciona. Un nombre que la consulta cubre entero va antes que uno
   que además dice otras cosas.
2. Entre lo que se llama así, primero lo que lleva también las palabras pequeñas que se han escrito («el muro
   de memoria» es el capítulo que se titula así antes que el término «muro de memoria»). Después, lo que
   enseña: el término, el capítulo y el apartado que lo explican, las láminas y lo demás. Los mitos, los hitos
   y las obras, al final.
3. En lo demás gana quien coincide mejor y, a igualdad, el nombre más corto. Si todo empata decide el orden
   alfabético del elemento, así que el mismo libro da siempre la misma lista.

Con una o dos letras se buscan los nombres que empiezan así (con o sin el artículo delante) y la palabra
exacta allí donde esté. Desde la tercera letra, cualquier palabra.

## Cómo se mide

```sh
node --expose-gc herramientas/busqueda/medir.ts
```

Arma un libro sintético del tamaño del terminado (`pruebas/buscador/libro-sintetico.ts`, siempre el mismo
con la misma semilla), escribe su índice y da lo que pesa cada parte sin comprimir, con gzip y con brotli, lo
que se tarda en poder buscar con las que han llegado y lo que cuesta cada pulsación al teclear nombres del índice letra a letra. Para que la
medida no se mezcle con el trabajo de otros, lánzalo con `flock /tmp/estratos-cpu.lock`.

## La batería de consultas

`pruebas/buscador/consultas.ts` guarda lo que escribiría un lector, en español y en inglés, con lo que tiene
que salir primero. `pruebas/buscador/bateria.prueba.ts` las pasa todas contra un libro hecho con los planes,
las obras y los hitos de verdad (`libro-real.ts`). Tienen que acertar todas, con y sin un espacio al final, y
al teclearlas letra a letra al menos nueve de cada diez no pueden dejar el primer puesto una vez que llegan a
él. Cuando un lector no encuentre algo, su consulta se añade a la lista.
