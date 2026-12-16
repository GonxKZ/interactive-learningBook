# Los datos de la biblioteca

El libro cita una biblioteca de 1.840 obras que vive fuera de este repositorio, en la carpeta de encima. Sus dos maestros, `CATALOGO_MAESTRO.json` y `GRAFO_RELACIONAL_Y_CRONOLOGIA.json`, son de solo lectura y no se publican, igual que los documentos. Lo que el libro lee de ellos está aquí, en `datos/`, y lo abre una sola función: `abrirBiblioteca()`.

## Dónde está cada cosa

| Ruta | Qué es | Quién la escribe |
|---|---|---|
| `datos/instantanea/*.jsonl` y `sello.json` | Los maestros proyectados: obras, hitos, aristas, hiperaristas, rutas y carpetas, una por línea y ordenadas por identificador | `pnpm instantanea`, nunca a mano |
| `datos/correcciones/accesos.json` | El acceso de las obras que el catálogo no basta para decidir | A mano |
| `datos/correcciones/prerrequisitos.json` | Qué es cada prerrequisito que parece el identificador de una obra y no lo es | A mano |
| `datos/correcciones/grafo.json` | Erratas y errores de contenido del grafo | A mano |
| `datos/ortografia/grafo.es.json` | Las tildes que faltan en los textos del grafo | Equipo de ortografía |
| `datos/textos/obras/<NN>.jsonl` | La ficha de cada obra: `{id, resumen, porQueImporta}` | Equipos de fichas, uno por carpeta |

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
- un texto para el lector que enseña un identificador.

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
- 158 aristas se escribieron juntando el arco y el límite del hito de origen con el mecanismo del de destino. No se corrigen aparte: se recomponen con los textos ya corregidos, y una fila sobre ellas es un error.

Cada corrección de contenido queda anotada en su elemento, y en las aristas que repiten su texto, para que la página pueda decir qué se ha corregido y por qué. La tabla está abierta: quien encuentre otro error añade su fila.

## Lo que la traducción decide

- **Las copias.** 85 obras están archivadas dos veces, en dos carpetas. La ficha repetida apunta a la original con `copiaDe` y toma su acceso y su licencia, porque es el mismo archivo. Eso cambia el acceso de 37 copias, y las parcialmente gratuitas quedan en 49 en lugar de las 54 que daría la regla ficha por ficha.
- **Las aristas que nombraban identificadores.** 41 decían «Dominar `<carpeta>` antes de abordar `<carpeta>`» y ahora dicen los títulos de las carpetas. 32 decían cuántas fuentes comparten dos carpetas y ponían obras de ejemplo por su identificador; se comprueba la cifra contra los archivos y se escriben los títulos.
- **El título del grafo**, «Hipergrafo Relacional, Espina Causal y Cronologia (1936-2026)», no tiene identificador y no pasa al dominio. Donde haga falta un nombre, es «Cronología».

## Cifras

Las comprueba `pruebas/biblioteca/real.prueba.ts`, que corre siempre, también sin la biblioteca en disco.

| | |
|---|---|
| Obras | 1.840, de las que 1.721 tienen archivo (1.636 distintos) y 119 son referencias comerciales |
| Páginas | 96.395 en PDF sueltos y 659 en PDF dentro de zip: 97.054 |
| Grafo | 187 hitos, 310 aristas, 15 hiperaristas, 10 rutas y 18 carpetas |
| Acceso | copia autorizada 908, obra abierta 450, documentación oficial 183, referencia comercial 119, propuesta 67, borrador de norma 62, parcialmente gratuita 49, documento de origen 2 |
| Prerrequisitos | 1.584: 499 obras, 29 carpetas y 1.056 saberes |

## Cuando no abre

| El mensaje dice | Qué hacer |
|---|---|
| «… no coincide con su sello: se ha cambiado a mano» | `pnpm instantanea` con la biblioteca en disco |
| «La instantánea no está al día» | Lo mismo, y comprobar el cambio de líneas antes de hacer commit |
| «el prerrequisito «x» parece el identificador de una obra que no existe» | Añadir «x» a `prerrequisitos.json` |
| «La corrección de «id».campo ya no corresponde» | El original ha cambiado: revisar la fila con el texto nuevo |
| «… enseña al lector el identificador «x»» | Corregir el texto en su tabla para que diga el título |
