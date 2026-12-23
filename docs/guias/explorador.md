# El explorador de la biblioteca

El explorador es la página `/biblioteca/`: todas las obras en una lista, con filtros que se combinan, búsqueda mientras se escribe y una gráfica de los noventa años en que se publicaron. Esta guía explica tanto la parte lógica (cómo se prepara el catálogo, cómo se filtra y qué se guarda en la dirección) como las páginas construidas (`/biblioteca/`, `/biblioteca/<obra>/` y `/biblioteca/carpetas/<carpeta>/`). El código de aplicación está en `src/application/biblioteca/`, los componentes en `src/ui/biblioteca/`, las páginas en `src/pages/biblioteca/` y las medidas en `pruebas/explorador/` y `pruebas/navegador/explorador/`.

## Del catálogo a la lista

El trabajo se reparte en tres momentos, para que el navegador haga lo mínimo:

1. **Al construir el sitio**, `compactar(biblioteca)` reduce el catálogo a un JSON con lo que hace falta para filtrar y pintar cada fila: identificador, título, autores y años de cada obra, y las obras de cada opción de cada faceta. Nada más: el resumen, la licencia completa o los requisitos están en la página de cada obra.
2. **Al recibir ese JSON**, `indexar(compacto)` prepara el índice: el texto de cada obra ya plegado para buscar, un conjunto de bits por opción, otro por año acumulado y las obras colocadas en cada orden. Con el catálogo real tarda unos 9 ms y se hace una vez.
3. **Con cada cambio del lector**, `explorar(indice, filtro)` cruza conjuntos y cuenta. No vuelve a mirar las obras una a una salvo para buscar texto.

Una obra es un número: su posición en el catálogo compacto. Los conjuntos de obras son `Uint32Array` en los que el bit `p` dice si la obra `p` está (`conjunto.ts`). Las 1753 obras caben en 55 números, así que cruzar dos filtros es un «y» de 55 palabras y contar lo que queda es sumar bits encendidos.

## Cada documento sale una vez

El catálogo tiene 1840 entradas, pero 85 son el mismo documento archivado en una segunda carpeta (`copiaDe` apunta al original). En el explorador cada documento sale una vez, porque encontrar el mismo archivo dos veces en una búsqueda confunde. Quedan 1755 documentos, y dos de ellos no se publican: el explorador tiene 1753 filas.

Los dos que no se publican son los documentos de origen de `00_fuentes_origen`, el material de partida del proyecto. `sePublica(recurso)` lo decide por su acceso: no salen en la lista, no cuentan en ninguna opción y su carpeta no se ofrece. Las páginas de la biblioteca siguen la misma regla.

Solo se juntan las copias que el catálogo marca como tales. Hay entradas distintas con el mismo título (tres de «The C Programming Language», por ejemplo, una en cada carpeta que lo usa) y siguen saliendo por separado. Decidir si son la misma obra le corresponde al catálogo.

- Lo que admite varios valores se junta: el documento está en la carpeta de su original y en la de cada copia, y en los temas y rutas de todas.
- Lo que solo admite uno lo pone el original: título, autores, años, tipo, nivel, acceso y licencia.
- Si una ruta o un tema citan la copia, cuentan el original. Si citan los dos, una sola vez.

Las copias siguen teniendo su página, `/biblioteca/<id-de-la-copia>/`, porque otras partes del libro pueden enlazarlas. Y la página de una carpeta lista todo lo catalogado en ella, copias incluidas.

## El año de una obra

Los filtros, la gráfica y el orden por años usan el **año en que se publicó por primera vez** (`anioOriginal`), que es lo que cuenta para la historia: «The Art of Computer Programming» empezó a publicarse en 1968, aunque la biblioteca lo guarde en su edición de 2022. Cuando la edición guardada es de otro año, la fila lo dice aparte.

## Facetas

Hay siete: carpeta, tipo, nivel, acceso, licencia, tema y ruta. **Dentro de una faceta basta con cumplir una de las opciones elegidas; entre facetas hay que cumplirlas todas.** Si se marcan «Artículo» y «Libro» y la carpeta 12, salen los artículos y los libros de la carpeta 12. A eso se suman las palabras buscadas y el intervalo de años.

Solo se ofrecen opciones que tienen alguna obra, y siempre en el mismo orden:

| Faceta | Clave en la dirección | Orden | Nombre |
|---|---|---|---|
| carpeta | los dos dígitos: `12` | el de las carpetas | el título de la carpeta |
| tipo | `libro`, `articulo`, `especificacion`, `curso`, `comercial` | ese | Libro, Artículo, Norma o manual, Curso o guía, De pago |
| nivel | `introductorio`, `intermedio`, `avanzado`, `consulta` | ese | Introductorio, Intermedio, Avanzado, De consulta |
| acceso | el del dominio: `obra-abierta`… | el de `ACCESOS` | la etiqueta de `FICHAS_DE_ACCESO` |
| licencia | propia: `mit`, `cc-by`, `permiso-del-autor`… | de la más libre a la más cerrada | en castellano (`nombres.ts`) |
| tema | el identificador sin `he-`: `concurrency-and-memory-models` | el del hipergrafo | el título del tema |
| ruta | el número: `5` | el del hipergrafo | el título sin «Ruta 5 —» delante |

Una familia de licencias que `nombres.ts` no conoce se enseña tal cual, al final, con una clave hecha de sus letras.

## Cuántas quedarían

Junto a cada opción, el explorador dice cuántas obras quedarían al pulsarla. Para eso cuenta cada faceta como si en ella no hubiera nada elegido, con el resto del filtro intacto. Llamemos `resto` a lo que cumple todo salvo esa faceta, `total` a lo que queda ahora y `elegidas` a la unión de las opciones marcadas en ella:

- **Marcar una opción** en una faceta vacía deja `resto ∩ opción`.
- **Marcar una más** suma lo suyo que aún no estaba: `total + |resto ∩ opción − elegidas|`.
- **Desmarcar la única** deja `resto` entero.
- **Desmarcar una de varias** quita lo que solo ella aportaba: `total − |resto ∩ opción − (lo que está en dos o más elegidas)|`.

Cada `Recuento` trae también `con`, las obras de la opción que cumplen el resto, y `elegida`.

Cuando no queda ninguna obra, `sinCadaCondicion` dice cuántas volverían al quitar cada condición (el texto, cada faceta, los años), para que la página proponga la salida más útil en vez de un «sin resultados».

La gráfica dibuja `porAnio`: lo que cumple todo **menos los años**. Así, mientras el lector arrastra sobre la gráfica, sigue viendo lo que hay fuera del intervalo elegido. `indice.totalPorAnio` es la biblioteca entera, para el fondo.

## Búsqueda

Se busca en el título, los autores, el año de primera publicación y el de la edición. Texto y búsqueda se pliegan igual (`texto.ts`): sin tildes ni mayúsculas, `ł` como `l`, `ß` como `ss`, las rayas y el signo menos como guiones, los apóstrofos curvos como rectos y sin los caracteres invisibles que trae un texto copiado de un PDF, como el guion de corte. Las comillas que rodean una palabra no cuentan, así que «"time clocks"» encuentra lo mismo que «time clocks». Cada palabra buscada tiene que aparecer, en cualquier orden y aunque sea a medias: «lamp 78» encuentra a Lamport en 1978. Cada campo va en su línea, para que una palabra no empiece en el título y acabe en un autor.

## Órdenes

- `anio`, el de partida: de lo más antiguo a lo más reciente. Recorre la historia desde Turing y casa con la gráfica.
- `anio-desc`: al revés.
- `titulo`: alfabético en castellano, con los números en su orden («Ch. 9» antes que «Ch. 10»).
- `lectura`: el orden recomendado (abajo).

A igual año se ordena por título; a igual título, por año; y al final por posición, para que el orden no dependa de nada más.

### Orden de lectura

El contrato `Recurso` no trae el `reading_order` del catálogo, así que el orden se calcula (`lectura.ts`):

1. Carpeta a carpeta, en su orden numérico, que ya respeta los requisitos entre carpetas.
2. Dentro de cada carpeta, de lo introductorio a lo que se consulta y, dentro de cada nivel, de lo más antiguo a lo más reciente.
3. Por encima de eso, una obra va siempre después de las de su carpeta que pide leer antes, aunque sean más difíciles. Los requisitos que se piden en círculo (A pide B y B pide A) no ordenan nada y se ignoran.

Los puntos de entrada de cada carpeta no mandan: mezclan obras de todos los niveles (en la carpeta 01, el artículo de Turing y el ABI de AMD64), así que ponerlos primero rompería el paso de lo fácil a lo difícil.

Con rutas elegidas, el orden de lectura sigue cada ruta en el orden en que la ruta propone leerla, una ruta detrás de otra y sin repetir obras.

## La dirección

El filtro entero vive en la dirección, para poder guardarlo, compartirlo y volver atrás:

```
/biblioteca/?q=lamport+1978&carpeta=12,16&tipo=articulo&ruta=5&desde=1970&hasta=1990&orden=titulo
```

- Los parámetros salen siempre en ese orden y solo si dicen algo: el filtro inicial es `/biblioteca/`.
- Los valores de una faceta van separados por comas, en el orden de sus opciones. Un parámetro repetido se junta con el anterior, como lo envía un formulario con casillas (la versión sin JavaScript).
- Los espacios van como `+`, y un `+` de verdad como `%2B`.
- Lo que no se entiende se descarta sin perder lo demás: opciones que no existen, parámetros desconocidos, codificaciones rotas, años que no son números.
- Los años al revés se dan la vuelta. Un intervalo que asoma fuera del catálogo se recorta, y si abarca el catálogo entero desaparece. Uno que cae entero fuera se queda como está, porque no deja ninguna obra; con un solo extremo pasado de largo («desde=2100») tampoco queda ninguna.
- El texto se guarda sin blancos de más y con 200 caracteres como mucho.

`leerDireccion` nunca falla y siempre devuelve un filtro en forma normal; `escribirDireccion(leerDireccion(x))` es estable. Las propiedades de `direccion.propiedades.ts` lo comprueban con direcciones manipuladas.

## Medidas

Las del encargo están en `pruebas/explorador/medidas.prueba.ts`, que se ejecuta con el resto de pruebas. El peso se comprueba siempre; el tiempo, solo cuando se pide, porque en una máquina ocupada mediría lo que hacen los demás:

- **El índice pesa menos de 120 KB comprimido con gzip.**
- **Cualquier combinación de filtros se resuelve en menos de 4 ms.** Se prueban 416 combinaciones: 400 al azar con semilla y 16 de las peores (todas las facetas a la vez, texto que coincide con casi todo, nueve palabras, la misma palabra cien veces, ninguna coincidencia). Cada una se repite siete veces y cuenta la mediana.

Se miden siempre con un catálogo inventado de 1840 entradas (`catalogo-inventado.ts`) y, si la biblioteca está en la máquina, también con el real, que `catalogo-real.ts` lee sin copiar nada en la rama. Bajo mutación no se ejecutan.

Para medir el tiempo, con la máquina en reposo, y guardar las cifras:

```sh
EXPLORADOR_MEDIDAS=/tmp/medidas.json flock /tmp/estratos-cpu.lock pnpm exec vitest run pruebas/explorador
```

Cifras del catálogo real, 16 de diciembre de 2026, en la máquina de desarrollo:

| Medida | Valor | Límite |
|---|---|---|
| Obras | 1753 | |
| Índice sin comprimir | 320 811 B | |
| Índice con gzip | 90 218 B | 120 000 B |
| Índice con brotli | 74 647 B | |
| Preparar el índice | 9 ms | |
| Filtrar, mediana | 0,113 ms | |
| Filtrar, percentil 99 | 0,28 ms | |
| Filtrar, peor combinación | 0,34 ms | 4 ms |

La búsqueda más cara que se ha encontrado a propósito, 78 palabras distintas de una y dos letras, las más frecuentes del catálogo, tarda 0,6 ms. Un navegador seis veces más lento que esta máquina seguiría por debajo de 4 ms.

## Las páginas de la biblioteca

El sitio construye cuatro rutas a partir de `abrirBiblioteca()`:

- `/biblioteca/`: dibuja al construir las siete facetas con sus recuentos, la gráfica de noventa años, las primeras 40 obras y el índice de las 17 carpetas. En pantallas estrechas el panel de filtros empieza plegado. Sin JavaScript, los enlaces a las 17 carpetas permiten recorrer toda la biblioteca.
- `/biblioteca/catalogo.json`: el índice compacto. El navegador no lo descarga al abrir `/biblioteca/` sin filtros; solo lo pide la primera vez que el lector busca, filtra, ordena, llega con parámetros en la dirección o se acerca al final de las 40 filas iniciales.
- `/biblioteca/<obra>/`: la ficha de cada una de las 1838 obras publicables, con lista completa de autores, años, acceso legal y licencia, requisitos previos, obras relacionadas, momentos de la historia, temas, rutas y citas en el libro. Las obras comerciales llevan marca y aviso propio y nunca ofrecen botón de apertura local.
- `/biblioteca/carpetas/<carpeta>/`: las 17 carpetas publicables en orden de lectura, con puntos de entrada, dependencias y listado completo.

Los hitos, los temas y las rutas tienen su página en la historia del libro:

- `/historia/`: el testigo, una columna con los ocho volúmenes en vetas y lo más antiguo abajo, que se recorre con una lupa. Detrás, los momentos por épocas, los temas y las rutas. Dónde va cada punto lo decide `src/application/historia/testigo.ts`; lo que hace la lupa, `src/ui/historia/lupa.ts`.
- `/historia/<hito>/`: el problema, la idea y lo que dejó por resolver, los momentos con los que está unido y de qué manera (`src/application/historia/uniones.ts`), quién lo cuenta y por dónde seguir. Pasando la última página se llega al siguiente por años.
- `/historia/temas/<tema>/` y `/rutas/<ruta>/`: los momentos de un tema en su tira de tiempo, y las carpetas y las obras de una ruta en el orden en que se leen.

El grafo tiene muchos textos que son apuntes. Los que están escritos para el lector van en `datos/textos/`, por el identificador de lo que cuentan, y `historiaPublica` (`src/application/historia/publica.ts`) los pone en su sitio al abrir el libro. También deja fuera el momento en que se encargó el libro, que solo se apoya en documentos que no se publican.

`pruebas/construccion/enlaces.prueba.ts` recorre todos los enlaces del sitio que deja `pnpm build` y falla si alguno lleva a una página o a un punto que no existe.

La lista virtual (`src/ui/biblioteca/lista-virtual.ts`) solo mantiene en el DOM las filas visibles y un margen de ocho por cada lado, mide sus alturas reales para ajustar el desplazamiento y conserva el foco cuando el lector se desplaza o filtra.

Cifras de la construcción completa y en Chrome (16 de diciembre de 2026):

| Medida | Valor | Límite |
|---|---|---|
| Páginas construidas (explorador, 17 carpetas, 1838 obras) | 1857 | |
| Tiempo de construcción de Astro | 2,3 s | |
| `/biblioteca/catalogo.json` con gzip | 91 037 B | 120 000 B |
| JavaScript inicial de `/biblioteca/` con gzip | 8094 B | 25 000 B |
| Peticiones a `catalogo.json` al cargar `/biblioteca/` | 0 | 0 |
| Infracciones de accesibilidad (axe, claro y oscuro) | 0 | 0 |
