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

`codificarNombrados` lo escribe en JSON por columnas (`formato.ts`). No escribe lo que se puede recalcular:
el identificador que sale del título, el padre y el contexto que se repiten de una entrada a la siguiente,
los datos de una obra que ya dice su contexto. Lo que explica un capítulo se apunta por posición. El archivo
lleva versión, y `decodificarNombrados` comprueba cada columna y dice cuál falla si algo no cuadra.

## Cómo se ordena

`prepararMotor` (`motor.ts`) parte cada nombre en palabras (sin tildes, en minúsculas, con «C++» como «cpp» y
«SwissTable» también como «swiss» y «table») y cada palabra de la consulta busca las del libro que pueden ser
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
con la misma semilla), escribe su índice y da su peso sin comprimir, con gzip y con brotli, lo que tarda en
leerse y prepararse y lo que cuesta cada pulsación al teclear nombres del índice letra a letra. Para que la
medida no se mezcle con el trabajo de otros, lánzalo con `flock /tmp/estratos-cpu.lock`.

## La batería de consultas

`pruebas/buscador/consultas.ts` guarda lo que escribiría un lector, en español y en inglés, con lo que tiene
que salir primero. `pruebas/buscador/bateria.prueba.ts` las pasa todas contra un libro hecho con los planes,
las obras y los hitos de verdad (`libro-real.ts`). Tienen que acertar todas, con y sin un espacio al final, y
al teclearlas letra a letra al menos nueve de cada diez no pueden dejar el primer puesto una vez que llegan a
él. Cuando un lector no encuentre algo, su consulta se añade a la lista.
