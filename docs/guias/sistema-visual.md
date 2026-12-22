# El sistema visual

Todo lo que se dibuja en el libro sale de aquí: los colores, la letra, las tramas de los volúmenes, los tipos de línea y los huecos de la página. La razón de cada decisión está en el [ADR 0009](../adr/0009-sistema-visual-a-dos-tintas.md). Esta guía cuenta cómo se usa.

Para verlo todo junto, las muestras de `src/ui/estilo/*.muestra.astro` salen en la galería.

## Tokens

Los tokens están en `#ui/estilo/tokens.css`, que carga cada página (la de capítulo lo lleva dentro del propio HTML). Un componente no lo importa: usa sus variables y no escribe un color, un tamaño de letra ni una distancia que no salga de ahí. La hoja declara las capas `base, armazon, componentes, utilidades`, y un componente escribe en `componentes`.

### Papel y tinta

| Token | Para qué |
|---|---|
| `--papel` | El fondo de la página. |
| `--papel-hundido` | Lo que queda por debajo del texto: bloques de código, paneles de un laboratorio. |
| `--papel-elevado` | Lo que flota encima: una ficha, un menú. |
| `--tinta` | El cuerpo del texto. |
| `--tinta-secundaria` | Rótulos, pies, comentarios del código. |
| `--tinta-tenue` | Lo accesorio: años, números de página. |
| `--linea`, `--linea-firme` | Separadores; la firme, para el borde de un control. |
| `--mesa`, `--mesa-clara` | Donde descansa el libro. |
| `--canto`, `--canto-hondo` | Las hojas vistas de canto. |
| `--sombra` | El color de cualquier sombra. Se mezcla con transparente. |

### La segunda tinta

Cada volumen tiene la suya. Se fija una vez, en cualquier contenedor, y todo lo de dentro la toma:

```html
<article data-volumen="4">…</article>
```

Dentro hay cinco tokens: `--acento` (texto, líneas y marcas), `--acento-suave` (rellenos grandes: una selección, una pieza activa), `--acento-tenue` (rellenos en reposo), `--sobre-acento` (texto sobre un relleno de `--acento`) y `--foco` (el anillo de foco). Fuera de cualquier volumen, la segunda tinta es un gris azulado.

Para dibujar varios volúmenes a la vez (el testigo, la portada) está la tinta de cada uno por su número: `--acento-v1` … `--acento-v8`. Las ocho comparten luminosidad y croma, así que ninguna pesa más que otra.

### Qué tinta va sobre qué papel

Estas combinaciones están garantizadas en los dos temas y en los ocho volúmenes; `src/ui/estilo/tokens.prueba.ts` las calcula sobre `tokens.css` tal cual está. Cualquier otra no lo está: si la necesitas, añádela a la prueba y que pase.

| Tinta | Sobre | Mínimo (WCAG · APCA) |
|---|---|---|
| `--tinta` | papeles, `--acento-tenue`, `--acento-suave` | 7:1 · Lc 75 |
| `--tinta-secundaria` | papeles, `--acento-tenue`, `--acento-suave` | 4,5:1 · Lc 60 |
| `--tinta-tenue` | papeles, `--acento-tenue` | 4,5:1 · Lc 60 |
| `--acento` | papeles, `--acento-tenue`, `--acento-suave` | 4,5:1 · Lc 60 |
| `--sobre-acento` | `--acento` | 4,5:1 · Lc 60 |
| `--foco` | papeles, `--acento-tenue`, `--acento-suave` | 3:1 · Lc 45 |
| `--linea-firme` | papeles | 3:1 · Lc 15 |
| `--linea` | papeles | 1,3:1 · Lc 15 |

Lc 75 es lo que pide APCA para el cuerpo del texto. Por eso `--acento` no sirve para texto corrido: un enlace dentro de un párrafo va en `--tinta`.

### Código

El código de los capítulos lo colorea Shiki con el tema `css-variables`, y los colores son tokens con los nombres que pone Shiki: `--astro-code-foreground`, `--astro-code-background` y `--astro-code-token-*` (`keyword`, `constant`, `string`, `comment`…). Van a dos tintas: lo que estructura el programa en `--acento`, cadenas y comentarios en `--tinta-secundaria`, el resto en `--tinta`, sobre `--papel-hundido`. Siguen al volumen en que está el bloque.

También están las dieciséis `--astro-code-ansi-*`, para las salidas de terminal que se escriben con ```` ```ansi ````. Shiki 4.6 no las usa por sí solo: las pone `integraciones/salidas-de-terminal.ts`.

### Medidas

- Letra: `--letra-prosa`, `--letra-interfaz`, `--letra-codigo`; cuerpos `--cuerpo-prosa` (17 px en un teléfono, 19 px en pantallas grandes), `--cuerpo-interfaz`, `--cuerpo-nota`, `--cuerpo-rotulo`; títulos `--titulo-1` a `--titulo-3`; pesos `--peso-normal` y `--peso-fuerte`.
- Espacio: `--e1` a `--e9`, múltiplos de 4 px.
- Página: `--ancho-prosa` (unos 68 caracteres de media con la letra del texto), `--ancho-margen`, `--ancho-indice`, `--ancho-testigo`, `--alto-barra`, `--separacion-margen`.
- Forma: `--radio`, `--radio-panel`, `--trazo`, `--trazo-firme`, `--sombra-panel`.

No hay tokens de `z-index`: una pieza que tiene que quedar por encima de otra es un `popover` o un `<dialog>` (COSTURAS).

Al imprimir, la página pasa siempre al tema claro.

## La letra

Tres familias, recortadas a los caracteres que usa el libro y renombradas, porque la licencia de Charis reserva su nombre a la versión original:

| Familia | Sale de | Para |
|---|---|---|
| Estratos Texto | Charis 7.000 | Leer: 400, cursiva y 600 |
| Estratos Interfaz | Archivo 2.001, variable, a un 88 % de anchura | Barra, rótulos, controles: de 400 a 700 |
| Estratos Código | Iosevka 22.1.2, sin ligaduras | Código, direcciones, volcados |

`pnpm fuentes` las prepara desde los paquetes que instala pnpm y escribe `public/fuentes/`, `src/ui/estilo/letra.css` y `src/ui/estilo/letra.ts`. No se editan a mano; si cambia una versión o un carácter, se vuelve a pasar `pnpm fuentes` y se sube lo que salga. Las licencias quedan junto a los archivos.

Cada cara está partida: el núcleo (todo el castellano, la puntuación, las flechas y los signos de uso diario) y cinco ampliaciones (latín de Europa, el resto del latín, griego, signos y dibujo de cajas), que el navegador solo pide si la página lleva alguno de esos caracteres. Los núcleos de las cinco caras que usa la página de lectura pesan 93 kB, del presupuesto de 120.

Los exponentes y los subíndices de la interfaz son los de la prosa. Archivo solo trae «¹», «²» y «³», y al completarlos con otra letra cada cifra de «10¹⁷» quedaba a una altura. De eso se encarga la familia «Estratos Exponentes», que no tiene archivos propios: usa los de Charis, y el navegador los pide solo si hay algún exponente en la página.

### Para que la página no se mueva

La letra se sirve con `font-display: swap`: el texto se lee desde el primer momento y toma la letra del libro en cuanto llega. Detrás de cada familia va un respaldo del sistema (Times New Roman, Arial y Courier New, o sus clones Liberation en Linux) con el tamaño y la altura de línea ajustados para que ocupe lo mismo, así que al cambiar de una a otra no se mueve nada (CLS 0 medido a 390, 1.024 y 1.440 px con una conexión lenta). `pruebas/navegador/letra.navegador.ts` lo comprueba en Chrome: el respaldo de cada cara se desvía menos de un 0,5 % en anchura y tiene la misma altura de línea y la misma línea base.

Para que llegue a tiempo, cada página pone en su `<head>`:

```astro
---
import PrecargaDeLetra from '#ui/estilo/PrecargaDeLetra.astro';
---
<head>
  <PrecargaDeLetra />
</head>
```

Sin la precarga, la primera visita empieza siempre con el respaldo. Una página que lleve caracteres de una ampliación (una «ł», un «⇒») precarga también ese archivo con `<PrecargaDeLetra ademas={[…]} />`; `ARCHIVOS_DE_LETRA` dice qué caracteres trae cada uno.

Dos cosas que se olvidan:

- `<code>`, `<kbd>` y `<pre>` traen de serie `font-family: monospace`. Hay que darles `var(--letra-codigo)` a ellos, no solo al contenedor.
- Charis solo tiene la mitad del alfabeto griego. Las letras griegas del texto salen todas del respaldo, para que una fórmula no mezcle dos dibujos.

## Las tramas de los volúmenes

Cada volumen tiene una trama, como los materiales en un corte técnico: puntos, horizontales, diagonales, rayado cruzado, contradiagonales, cuadrícula, ladrillos y verticales, del I al VIII. Funcionan en blanco y negro y para quien no distingue los colores. Lo que evoca cada una está en `src/ui/estilo/tramas.ts`.

En HTML, con `tramas.css`, un elemento vacío o su `::before`:

```html
<span data-trama aria-hidden="true"></span>        <!-- la del volumen en que está -->
<span data-trama="3" aria-hidden="true"></span>    <!-- la del volumen III, con su tinta -->
```

La trama se pinta con `--trama-tinta`, que por defecto es la tinta del volumen; para una trama en negro, `--trama-tinta: var(--tinta)`. Se imprime tal cual y, con colores forzados, sale en el color del texto.

En SVG, la página lleva una vez `<Tramas />` (`#ui/estilo/Tramas.astro`) y cualquier figura rellena con `fill="url(#trama-v3)"`.

## Los tipos de línea

Cinco, uno por clase de verdad, siempre junto a su nombre escrito:

| Clase | Línea | `data-linea` |
|---|---|---|
| Norma o especificación | continua gruesa | `norma` |
| Implementación | continua fina | `implementacion` |
| ABI | de trazo y punto | `abi` |
| Observación medida | graduada, como una regla | `observacion` |
| Ilustración simplificada | discontinua | `ilustracion` |

Con `lineas.css`, `data-linea` subraya un texto (también cuando ocupa varias líneas) o pone una regla bajo un bloque, del color del texto; `--linea-color` lo cambia. En SVG se usan los mismos tokens: `stroke-width: var(--trazo-abi); stroke-dasharray: var(--trazos-abi)`. La graduada son dos trazos sobre el mismo camino, el continuo y el de las marcas (`--alto-marcas-observacion`, `--marcas-observacion`).

## Los huecos de la página

La columna de lectura tiene tres huecos y cada pieza dice en cuál va:

| Hueco | Ancho | Cómo |
|---|---|---|
| Texto | `--ancho-prosa` | Lo normal: no hace falta decir nada. |
| Margen | `--ancho-margen`, a la derecha del texto | `data-hueco="margen"`. Si no cabe, vuelve al texto con su ancho. |
| Ancho | el texto y el margen juntos | `data-hueco="ancho"`. Para láminas, tablas y laboratorios que piden sitio. |

Con `huecos.css`, la columna es un elemento con `data-huecos` dentro de un contenedor con `container: lectura / inline-size`. Las piezas son hijas directas de la columna, y una del margen va justo antes del párrafo al que acompaña: queda a su altura y, si no hay sitio a la derecha, encima de él. Dos seguidas no se montan.

Cada hueco es un contenedor llamado `hueco`: lo de dentro se adapta con `@container hueco (…)`, nunca con el ancho de la ventana.
