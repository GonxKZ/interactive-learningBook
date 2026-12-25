# El buscador

El buscador contesta mientras el lector escribe. Tiene dos fuentes. La primera es un índice pequeño de las
cosas con nombre del libro: términos, capítulos, apartados, láminas y sus piezas, disecciones, laboratorios
con sus mesas y escenas, instrumentos con sus escenas, fórmulas, secuencias, rayos X, mitos, hitos, temas,
rutas, colecciones y obras. Ese índice cabe en la memoria del navegador y responde en el acto. La segunda es
el texto completo de las páginas, que indexa Pagefind y llega después.

En un libro, un buscador es el índice alfabético del final. Al pulsar Ctrl+K, el libro se abre por esas
páginas: la palabra se escribe en la cabecera, los renglones se componen debajo con su línea de puntos y el
lugar de cada cosa, y elegir uno lleva a su página.

Esta guía cuenta cómo se arma el índice de nombres, cómo viaja, cómo se ordenan los resultados, cómo es el
índice por fuera y cómo se mide todo.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../diagramas/buscador-oscuro.svg">
  <img src="../diagramas/buscador.svg" alt="Cómo se busca. Lo que se escribe va a la vez a dos sitios. El índice de nombres, que cabe en la memoria del navegador, contesta en el acto. El texto entero de las páginas llega un poco después. Delante va lo que se llama así; detrás, lo que lo menciona." width="838">
</picture>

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

Las dos primeras se piden cuando el lector abre el índice, y se busca en cuanto llega la primera. La
tercera, que pesa 66,4 KB con gzip, solo se pide cuando alguien busca de verdad en la biblioteca: al elegir
«Buscar solo en la biblioteca», que sale al final de cualquier búsqueda. Desde entonces sus obras salen
también al buscar en todo. Quien no la use descarga 172,5 KB y no los 238,9 KB del índice entero.

Cada parte usa las palabras y las entradas de las anteriores, así que se leen en ese orden. Con un libro del
tamaño del terminado (19 937 cosas con nombre), pesan esto comprimidas:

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

`src/pages/buscar/[parte].ts` publica las partes en `/buscar/nombres-1.bin`, `-2.bin` y `-3.bin`, ya comprimidas
con gzip, que es lo que saben abrir por su cuenta los navegadores (`DecompressionStream`). Delante de cada una
va una huella del índice entero: si el sitio se publica de nuevo mientras alguien lee, las partes viejas y las
nuevas no casan, y se piden otra vez sin la copia guardada.

Solo entra lo que tiene página (`con-pagina.ts`): si nadie ha escrito todavía la ruta de las fórmulas, no salen
en la búsqueda, y el día que exista `src/pages/formulas/[id].astro` aparecen solas.

En el navegador todo el trabajo lo hace un trabajador aparte (`src/infrastructure/busqueda/trabajador.ts`), así
que la página no se para mientras se lee el índice ni mientras se busca. Una respuesta que llega tarde se tira:
cada pregunta lleva su número y solo vale la última.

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

## El índice abierto

La interfaz está en `src/ui/buscador/` y lo que decide qué se ve, en `src/application/busqueda/paleta.ts`, que
no sabe nada del navegador: recibe lo que pasa (se ha escrito, ha contestado el índice, se ha movido la
elección) y devuelve lo que hay que enseñar.

El índice se compone en la misma página doble del libro, con sus medidas, y en un teléfono en una sola. Los
renglones van en columnas del alto de la página: nada baja, y lo que no cabe sigue en la siguiente, que se
pasa por la esquina o con el dedo. El uñero de la derecha abre por una letra, y la cinta devuelve a la página
en la que se estaba.

Lo que ya se ve no se mueve. Los nombres llegan primero y el texto de las páginas después, y lo nuevo se suma
detrás. Al abrirlo pasan unas hojas (`pasar-hojas.ts`), que en la página en la que caen van por debajo de lo
escrito, para que se pueda leer y teclear desde el primer fotograma.

Si se escribe «tema» o «siguiente», salen los mandos de la página, y con `>` delante se busca solo entre
ellos. Lo último que se abrió se recuerda en `localStorage`, sin salir del dispositivo.

| Tecla | Qué hace |
|---|---|
| Ctrl+K, Cmd+K | Abre el índice. Si está abierto, lo cierra |
| Flecha arriba y abajo | Cambia de renglón |
| Av Pág y Re Pág | Salta al apartado siguiente o al anterior |
| Intro | Va a la página. Con Ctrl o Cmd, en otra pestaña |
| Retroceso, sin nada escrito | Vuelve a buscar en todo el libro |
| Escape | Deja de buscar solo en un sitio y, si no lo hacía, cierra |

Elegir una pieza de una lámina que está en la página que se lee no cambia de página: la busca, la muestra y la
levanta, enviando `{ tipo: 'abrir', elemento }` al canal de lectura.

### Abrirlo desde una página

`integraciones/buscador.ts` pone en todas las páginas un guion pequeño que atiende Ctrl+K (⌘K en un Mac) y los
enlaces con `data-buscar`. El código de la paleta se trae al acercarse a uno de esos enlaces, y el índice, al
abrirlo. El guion que lleva cada página no llega a 1 KB con gzip, y una prueba de navegador lo vigila. No hay atajo de una sola tecla, porque a quien dicta por voz se le abriría solo (WCAG 2.1.4), y en un
campo de texto Ctrl+K sigue siendo de quien escribe.

Para enlazarlo basta un `<a href="/buscar/" data-buscar>`. Sin JavaScript lleva a la página del índice.

Los mandos de la página salen en el índice si llevan `data-mando`, un `aria-label` que diga lo que hacen y, si
tienen tecla, `aria-keyshortcuts`. Los de dentro de una lámina no salen, porque dependen de la pieza que esté
levantada. «Ir al capítulo siguiente» y «Volver al capítulo anterior» se toman de los enlaces con `rel="next"` y
`rel="prev"` o de `data-siguiente` y `data-anterior`, que lleva el libro abierto (`[data-libro]`).

### La página `/buscar/`

Es el mismo pliego con el índice alfabético entero, que está en el HTML: se lee sin JavaScript, se pasa por
letras y se imprime. Lo compone `indiceAlfabetico` (`alfabetico.ts`). Los artículos van detrás («muro de
memoria, El») salvo en los títulos que son una frase, y los otros nombres de un término remiten a él («falso compartido. *Véase* compartición falsa»).
Con `?q=` se enlaza una búsqueda: `/buscar/?q=tlb`.

## Cómo se mide

```sh
node --expose-gc herramientas/busqueda/medir.ts
```

Arma un libro sintético del tamaño del terminado (`pruebas/buscador/libro-sintetico.ts`, siempre el mismo
con la misma semilla), escribe su índice y da lo que pesa cada parte sin comprimir, con gzip y con brotli, lo
que se tarda en poder buscar con las que han llegado y lo que cuesta cada pulsación al teclear nombres del
índice letra a letra. Los tiempos son de procesador, así que salen parecidos aunque la máquina esté ocupada.

## La batería de consultas

`pruebas/buscador/consultas.ts` guarda lo que escribiría un lector, en español y en inglés, con lo que tiene
que salir primero. `pruebas/buscador/bateria.prueba.ts` las pasa todas contra un libro hecho con los planes,
las obras y los hitos de verdad (`libro-real.ts`). Tienen que acertar todas, con y sin un espacio al final, y
al teclearlas letra a letra al menos nueve de cada diez no pueden dejar el primer puesto una vez que llegan a
él. Cuando un lector no encuentre algo, su consulta se añade a la lista.
