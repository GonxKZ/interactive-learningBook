# Los datos de la biblioteca

El libro cita una biblioteca de 1840 obras que vive fuera de este repositorio, en la carpeta de encima. Sus dos maestros, `CATALOGO_MAESTRO.json` y `GRAFO_RELACIONAL_Y_CRONOLOGIA.json`, son de solo lectura y no se publican, igual que los documentos. Lo que el libro lee de ellos está aquí, en `datos/`, y lo abre una sola función: `abrirBiblioteca()`.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../diagramas/datos-oscuro.svg">
  <img src="../diagramas/datos.svg" alt="De la biblioteca al libro. Los dos archivos maestros solo se leen. De ellos sale una copia con las fichas, sellada para que nadie la cambie a mano. Encima se ponen las tablas que sí se escriben a mano: correcciones, tildes, resúmenes y obras añadidas. Todo junto se comprueba y se abre con una sola función." width="838">
</picture>

## Dónde está cada cosa

| Ruta | Qué es | Quién la escribe |
|---|---|---|
| `datos/instantanea/*.jsonl` y `sello.json` | Los maestros proyectados: obras, hitos, aristas, hiperaristas, rutas y carpetas, una por línea y ordenadas por identificador | `pnpm instantanea`, nunca a mano |
| `datos/correcciones/accesos.json` | El acceso de las obras que el catálogo no basta para decidir | A mano |
| `datos/correcciones/prerrequisitos.json` | Qué es cada prerrequisito que parece el identificador de una obra y no lo es | A mano |
| `datos/correcciones/grafo.json` | Erratas y errores de contenido del grafo | A mano |
| `datos/correcciones/catalogo.json` | Lo que el catálogo dice mal de una obra, comprobado en su archivo | A mano |
| `datos/ortografia/grafo.es.json` | Las tildes que faltan en los textos del grafo | Equipo de ortografía |
| `datos/textos/obras/<NN>.jsonl` | La ficha de cada obra que se publica: `{id, resumen, porQueImporta}`. Los dos documentos de `00_fuentes_origen` no tienen, porque nadie los ve | Equipos de fichas, uno por carpeta |
| `datos/anadidas/<id>.json` | Una obra que el libro cita y la biblioteca no tiene | A mano, quien la necesita |

La biblioteca se busca subiendo carpetas desde el repositorio hasta encontrar `CATALOGO_MAESTRO.json`. `BIBLIOTECA_RAIZ` la señala a mano; si apunta a una carpeta sin catálogo, es como no tenerla. No se escribe la ruta en ningún sitio.

## La instantánea

Guarda las seis colecciones de los maestros tal cual, salvo los dos documentos de `00_fuentes_origen`, que van sin autores ni dirección. Lo demás no entra: `root_directory`, que es una ruta personal; las cabeceras (título, fecha y versión de cada maestro); los resúmenes, índices y cifras, que se recalculan desde las colecciones salvo una, cuántos PDF hay dentro de los zip (9); y `prompt_blocks_coverage`, los títulos de los bloques del encargo (A a T) y sus carpetas, que el libro no usa y que solo estaban ahí. Cada archivo es JSON compacto, una línea por elemento, en el orden de los identificadores, así que un cambio en el catálogo se ve como un cambio en sus líneas.

`sello.json` guarda la huella SHA-256 de los dos maestros y la de cada archivo con su número de líneas. Si alguien edita un archivo a mano y no rehace el sello, la biblioteca no abre y dice cuál. El sello no es una firma: quien también lo recalcule a mano lo engaña, y eso solo lo descubre `pnpm instantanea --comprobar` en una máquina con la biblioteca.

```bash
pnpm instantanea               # la regenera desde los maestros
pnpm instantanea --comprobar   # falla si no coincide con los maestros
```

Antes de escribir, `pnpm instantanea` pasa cada archivo por las reglas de la guardia de publicación. Si uno no podría publicarse, no escribe ninguno. Sin la biblioteca, `--comprobar` revisa solo el sello.

`obras.jsonl` pesa 3,53 MiB y la guardia no deja pasar archivos de más de 4. Si el catálogo crece, habrá que partirlo por carpeta.

## Abrir la biblioteca

```ts
import { abrirBiblioteca } from '#infra/biblioteca/biblioteca.ts';

const biblioteca = await abrirBiblioteca();
biblioteca.recursos.get('lipp-2018-meltdown'); // un Recurso
biblioteca.hipergrafo.hitos; // los 187 hitos, con sus textos corregidos
biblioteca.correcciones.get('e-123'); // qué se corrigió en esa arista y por qué
biblioteca.sinFicha; // obras que todavía usan el texto del catálogo
```

Es infraestructura: la llaman las páginas y la composición, que se la pasan a la aplicación por el puerto `Biblioteca` (`src/application/libro/libro.ts`). Se lee una vez por proceso.

No abre si encuentra cualquiera de estos defectos, y los enumera todos con su ruta:

- un campo de más, de menos o con otro tipo, en los maestros, la instantánea o las tablas;
- un archivo de la instantánea que falta, sobra o no coincide con su sello;
- un identificador que apunta a algo que no existe, o una referencia que no se devuelve;
- una obra que dice dos cosas de sí misma: una referencia comercial con archivo, un PDF sin páginas, dos fichas del mismo archivo que no se conocen;
- una fila de las tablas que ya no corresponde a los datos;
- un texto para el lector que enseña un identificador;
- una obra añadida que repite un identificador o una dirección de la biblioteca, o cuya dirección cambia de contenido.

`biblioteca.modo` dice `instantanea` cuando los documentos no se han comprobado uno a uno.

## Las tablas escritas a mano

Ninguna toca los maestros. Se aplican al abrir la biblioteca, y cada fila tiene que seguir correspondiendo a los datos: si el catálogo cambia por debajo, la fila se convierte en un error en lugar de aplicarse a ciegas.

### Acceso

El libro usa ocho clases de acceso y las asigna con la regla de la ADR 0003, en este orden: documento de origen, referencia comercial, gratuita en parte, lo que diga esta tabla, obra abierta si la licencia es libre, documentación oficial y copia autorizada.

```json
{
  "04-especificacion-2011-wg14-c11-n1570": {
    "acceso": "borrador-de-norma",
    "motivo": "N1570 es un borrador del comité de C (WG14) para C11. Puede diferir de la norma publicada, que se compra a ISO."
  }
}
```

Cada una de las 107 obras que el catálogo llama `borrador_estandar_publico` necesita una fila: en ella o, si es una copia, en su original. La tabla no puede nombrar copias ni cambiar un acceso que el catálogo ya fija (documento de origen, referencia comercial o gratuita en parte). Hoy tiene 128 filas: 66 propuestas, 58 borradores y 4 documentos oficiales del comité.

### Prerrequisitos

El catálogo mezcla en la misma lista identificadores de obras, de carpetas, saberes escritos con palabras e identificadores que no existen. Lo que parece un identificador y no lo es tiene que estar en la tabla, que dice qué es:

```json
{ "beej-c": { "obra": "04-libro-2026-beej-c" }, "c_basico": { "saber": "C básico" } }
```

También vale `{ "carpeta": "<id>" }`. Una obra siempre se nombra por su original, no por una copia.

### Grafo

```json
{
  "id": "ms-1987-peyton-jones-fp-implementation",
  "campo": "mechanism_or_pattern",
  "clase": "contenido",
  "dice": "Traduccion a supercombinadores, G-machine y Spineless Tagless G-machine (STG) sobre codigo C/LLVM (Simon Peyton Jones 1987-1992).",
  "debeDecir": "Traducción a supercombinadores, G-machine y Spineless Tagless G-machine (STG) sobre código C (Simon Peyton Jones 1987-1992).",
  "motivo": "LLVM todavía no existía: es de Lattner y Adve, 2004, y no aparece en ninguno de los dos libros del hito.",
  "fuentes": ["06-2004-lattner-adve-llvm-cgo"]
}
```

- `dice` es el texto original entero, letra por letra. Si no coincide, la fila es un error.
- Una `errata` cambia letras. Una corrección de `contenido` cambia lo que se afirma y cita en `fuentes` las obras del catálogo que lo demuestran, después de haberlas abierto.
- `debeDecir` sustituye el campo entero y manda sobre la ortografía, así que lleva sus tildes.
- Si la corrección solo pone tildes, eñes o diéresis, va en la ortografía, que no admite otras marcas (`src/domain/hipergrafo/ortografia.ts`).
- 158 aristas se escribieron juntando el arco y el límite del hito de origen con el mecanismo del de destino. Unen dos hitos que van seguidos por año en la lista de su tema, y eso no hace que uno salga del otro. 142 llevan aquí el tipo `related_topic`, y se lee «Van seguidos en la lista…». Las otras 16 sí cuentan una causa o una influencia: tienen su propia razón en `rationale`, sin corchetes, y citan la obra que lo dice.
- `campo` también puede ser el `type` de una arista. Decir que dos vecinos de lista solo son vecinos no necesita obra. Cualquier otro cambio de tipo, sí.
- `id` puede ser una lista cuando varios elementos dicen lo mismo y se corrigen por lo mismo.
- Antes de escribir que un hito sale de otro, busca el de partida en **todas** las obras del de llegada, y copia en `motivo` la frase que lo cuenta. `pruebas/biblioteca/real.prueba.ts` falla si un vínculo de lista vuelve a contar una causa sin su razón y su obra.

Cada corrección de contenido queda anotada en su elemento, y en las aristas que repiten su texto, para que la página pueda decir qué se ha corregido y por qué. La tabla está abierta: quien encuentre otro error añade su fila.

### Catálogo

Lo que el catálogo dice mal de una obra, comprobado abriendo su archivo: un título que no es el del documento, autores que no lo firman, un año, una licencia o una dirección equivocados, o un archivo que es otro documento.

```json
{
  "id": "03-paper-2022-weiner-tmo-2022",
  "campo": "local_path",
  "dice": "03_sistema_operativo_y_memoria_virtual/papers/2022_weiner_tmo_transparent_memory_offloading_asplos22.pdf",
  "debeDecir": null,
  "motivo": "El archivo guardado con esta obra es otro artículo, sin relación con ella: «Torsion theories of simplicial groups with truncated Moore complex», de Guillermo Andrés López Cafaggi, sobre teoría de categorías.",
  "prueba": "Página 1 del PDF local: «Torsion theories of simplicial groups with truncated Moore complex · arXiv:2202.07067v1 [math.CT] 14 Feb 2022 · Guillermo Andrés López Cafaggi»."
}
```

- `campo` es el nombre del catálogo: `title`, `authors`, `year`, `first_year`, `license`, `license_family`, `canonical_url` o `local_path`. El esquema comprueba qué tipo de valor lleva cada uno en `dice` y en `debeDecir`.
- `dice` es el valor entero del catálogo. Si ya no coincide, la fila es un error.
- `local_path` solo puede pasar a `null`: la obra se queda sin archivo y la página no enlaza como suyo un documento que es de otra. `canonical_url` puede quedar vacía si no hay una dirección comprobada que poner.
- La licencia de una copia y su familia van en la fila de su original, porque la copia las toma de él.
- Si la misma corrección vale para varias obras, `id` es la lista de sus identificadores. Al leer la tabla se reparte en una fila por obra, y cada una se comprueba por separado.
- `license_family` puede pasar a dos familias que el catálogo no tiene: `Creative Commons BY-ND`, que deja compartir la obra sin modificarla, y `Otra licencia abierta`, para las que tienen pocas obras (la de Python, MPL, Boost, W3C o la Open Publication License). Cuál es lo dice `license`.
- `motivo` es lo que la página de la obra puede contar al lector. `prueba` dice dónde se comprueba: la página, el encabezado o el pie del documento, o la fuente consultada y la fecha.

Las filas se aplican al abrir la biblioteca, antes de traducir el catálogo, y la obra guarda anotado lo que decía cada campo. La instantánea no cambia: sigue siendo la copia fiel de los maestros que comprueba el sello.

Después se vuelve a mirar lo que una fila puede romper: que una edición no quede fechada antes que la primera y que una obra no pierda un archivo que su copia conserva.

Hoy tiene 445 filas, que son 638 correcciones sobre 422 obras:

| Qué | Correcciones |
|---|---|
| Familias de licencia | 225 |
| Títulos | 155 |
| Licencias | 114 |
| Autores | 96 |
| Años, de la edición y de la primera | 34 |
| Direcciones | 10 |
| Archivos que son otro documento | 4 |

**La familia de licencia** decide si una obra es abierta, y el catálogo la había asignado buscando letras sueltas: daba por MIT lo que decía «Limited», «Summit», «Mitzenmacher» o «MIT Press», por GPL lo que decía «SIGPLAN» y por BSD o ISC lo que decía «ISCA». Al revés, tenía por cerradas las clases de MIT OpenCourseWare y la documentación de Python. Con la tabla, 133 obras pasan a ser abiertas y 57 dejan de serlo. `pruebas/biblioteca/real.prueba.ts` comprueba las dos direcciones: toda obra abierta nombra en `license` una licencia de su familia, y ninguna licencia abierta acaba en una familia que no lo es.

**Si el archivo es otro documento**, hay dos salidas. Cuando no tiene nada que ver con la obra (tres artículos de matemáticas y un informe de Berkeley sobre redes de procesos), la obra se queda sin él, con la dirección y la licencia de la edición que existe. Cuando trata del mismo tema y la dirección del catálogo también lleva a él, la ficha pasa a decir lo que es: JumpSwitches, la charla de ensamblador de MIT 6.S096 y el repaso de los hashes de cuco de Charles Chen.

## Las obras añadidas

Un capítulo puede necesitar una fuente que no está descargada. Se escribe en `datos/anadidas/`, una por archivo, y se cita con `<F>` como las demás. La biblioteca y la instantánea no se tocan: las 1840 obras siguen siendo 1840, y las añadidas se cuentan aparte (`esDeLaBiblioteca`, `obrasAnadidas`).

El archivo se llama como la obra. Lleva los campos del catálogo que tienen sentido sin documento, con sus mismas reglas, y tres más:

| Campo | Qué dice |
|---|---|
| `edition` | La versión, la etiqueta o la fecha que fija su texto: «documentación de Python 3.15.3» |
| `opened` | El día en que la abriste. Los datos se copian de su portada, no de un buscador |
| `chapters` | Los capítulos que la piden |

- **La dirección no puede cambiar de contenido.** La documentación de Python lleva su versión entera (`/release/3.15.3/`, y no `/3/` ni `/3.15/`), la de Linux está en `www.kernel.org/doc/html/v6.18/`, un artículo de arXiv acaba en `v3` y un archivo de GitHub va con su etiqueta (`blob/refs/tags/v3.15.3/`) o con el commit entero: `blob/v3.15.3/` no vale, porque una rama puede llamarse así. `latest`, `stable`, `main`, las ramas, Wikipedia y cppreference sin enlace permanente no se admiten.
- **La licencia se comprueba en la propia obra**, y `license` dice cuál es.
- **`first_year`** es el año de la primera edición si la obra lo dice. Si no, el de esta.
- **Alguien la tiene que citar.** `pnpm contenido:comprobar` falla si los capítulos de `chapters` están escritos y nadie la cita. Mientras alguno esté sin escribir, la obra queda a la espera.
- **Que exista y diga eso solo lo ve una persona.** Una ficha inventada con los campos bien puestos pasa todas las comprobaciones, así que quien revisa el PR abre cada dirección y la compara con la ficha.

En su página y en el cajón se lee que no está descargada, qué edición es y qué día se abrió. No hay ningún documento local que abrir.

## Lo que la traducción decide

- **Las copias.** 85 obras están archivadas dos veces, en dos carpetas. La ficha repetida apunta a la original con `copiaDe` y toma su acceso y su licencia, porque es el mismo archivo. Eso cambia el acceso de 37 copias, y las parcialmente gratuitas quedan en 49 en lugar de las 54 que daría la regla ficha por ficha.
- **Las aristas que nombraban identificadores.** 41 decían «Dominar `<carpeta>` antes de abordar `<carpeta>`» y ahora dicen los títulos de las carpetas. 32 decían cuántas fuentes comparten dos carpetas y ponían obras de ejemplo por su identificador; se comprueba la cifra contra los archivos y se escriben los títulos.
- **El título del grafo**, «Hipergrafo Relacional, Espina Causal y Cronologia (1936-2026)», no tiene identificador y no pasa al dominio. Donde haga falta un nombre, es «Cronología».

## Cifras

Las comprueba `pruebas/biblioteca/real.prueba.ts`, que corre siempre, también sin la biblioteca en disco.

| | |
|---|---|
| Obras | 1840, de las que 1721 traen archivo (1636 distintos; cuatro son otro documento y no se enlazan) y 119 son referencias comerciales |
| Páginas | 96 395 en PDF sueltos y 659 en PDF dentro de zip: 97 054 |
| Grafo | 187 hitos, 310 aristas, 15 hiperaristas, 10 rutas y 18 carpetas |
| Acceso | copia autorizada 863, obra abierta 526, documentación oficial 152, referencia comercial 119, propuesta 67, borrador de norma 62, parcialmente gratuita 49, documento de origen 2 |
| Prerrequisitos | 1584: 499 obras, 29 carpetas y 1056 saberes |

## Cuando no abre

| El mensaje dice | Qué hacer |
|---|---|
| «… no coincide con su sello: se ha cambiado a mano» | `pnpm instantanea` con la biblioteca en disco |
| «La instantánea no está al día» | Lo mismo, y comprobar el cambio de líneas antes de hacer commit |
| «el prerrequisito «x» parece el identificador de una obra que no existe» | Añadir «x» a `prerrequisitos.json` |
| «La corrección de «id».campo ya no corresponde» | El original ha cambiado: revisar la fila con el texto nuevo |
| «… va en su original, «x»: una copia toma su licencia» | Llevar la fila a la obra original |
| «Tras corregirla, «id» es de … y se publicó por primera vez en …» | Corregir también `first_year`, o revisar el año |
| ««id» se queda sin archivo y «x», que tiene el mismo, no» | Añadir la misma fila de `local_path` a «x» |
| «… enseña al lector el identificador «x»» | Corregir el texto en su tabla para que diga el título |
