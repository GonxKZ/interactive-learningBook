# El libro y sus páginas

Cómo se convierte tu capítulo en páginas, qué puedes esperar de ellas y cómo verlo mientras lo escribes. Por qué es así está en [0016](../adr/0016-un-libro-con-paginas.md).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../diagramas/paginas-oscuro.svg">
  <img src="../diagramas/paginas.svg" alt="Cómo se convierte un capítulo en páginas. El capítulo es una sola tira de texto y dibujos, en orden. El navegador la corta en columnas del tamaño de la pantalla. En un portátil se ven dos páginas y la hoja se dobla al pasar. En un teléfono se ve una, y salen más. Un mismo párrafo, el 12, tiene la misma dirección en todas: almohadilla p12." width="838">
</picture>

## Lo que pone el libro por ti

Un capítulo es solo su texto. El archivo `contenido/v2/procesos.mdx` empieza directamente por el primer párrafo, sin título ni datos arriba. Lo demás sale del plan (`contenido/plan/volumen-2.ts`):

| En el libro | Sale de |
|---|---|
| Portadilla: volumen, número, título y pregunta | La ficha del capítulo en el plan |
| «Conviene leer antes…» | `prerrequisitos` |
| Página 2: lo que sabrás e índice con números de página | `promesa` y tus titulares `##` y `###` |
| Cabecera de cada página | El volumen a la izquierda y el capítulo a la derecha |
| Notas al pie | Las citas que hay en esa página |
| «Se lee bien junto a…» y el capítulo que sigue | `dialogaCon` y el orden del plan |
| Grosor de las hojas a cada lado | Cuántos capítulos van antes |

Un capítulo del plan que aún no está escrito se nombra sin enlace.

## Cómo se componen las páginas

En una pantalla ancha y en un teléfono tumbado el libro se abre por dos páginas. En una tableta de pie y en un teléfono derecho se ve una. El mismo capítulo tiene más o menos páginas según la pantalla y el tamaño de la letra, así que **no escribas «en la página siguiente» ni «aquí arriba»**: nombra la figura o el apartado.

- Un título nunca se queda solo al pie de una página, y un párrafo no deja una línea suelta a ningún lado.
- Un dibujo, una nota al margen y la fila de una tabla no se parten.
- Un listado o una salida de hasta seis líneas no se parte. Uno más largo sí, con tres líneas a cada lado como poco.
- Una tabla se parte entre filas, con dos a cada lado como poco, y repite su cabecera. En una página estrecha, como la de un teléfono, una de tres columnas o más se lee por filas: cada una lleva delante de cada dato el nombre de su columna. Una de dos también, si quien lee agranda la letra.
- El enunciado de una pregunta no se parte y va con todas sus opciones. Su respuesta puede empezar en la página siguiente.
- Una solapa cerrada va entera en una página y tapa el primer tramo de lo que guarda, unas seis líneas. Al abrirla empieza en el mismo sitio, sigue en las páginas que haga falta y corre lo que viene detrás.
- La frase que presenta un listado, una lista o una tabla se va con ellos.
- Una fórmula que no cabe en el renglón sigue debajo, partida tras un signo.

Un dibujo que no cabe en lo que queda de página pasa a la siguiente y deja un hueco. Si es alto, ponlo donde el texto que lo sigue no dependa de él.

Tampoco hace falta que cuides los renglones. Al construir se unen con un espacio que no se parte la cifra y su unidad («80 ns»), los millares («65 536»), un producto («1000 × 1000») y «página 31», «capítulo 3», «línea 24» o «§ 6.5». Tampoco se parten los nombres con guion y cifra o sigla, como «Cortex-M4» o «RISC-V». Un trozo de código de hasta 24 caracteres va entero en su renglón, con la coma o el paréntesis que lleve pegado; uno más largo puede partirse, porque en un teléfono no cabría. El texto del código no cambia.

## Las notas

`<Nota>` se arrima al borde de la página y el texto la rodea si es corta: hasta 80 palabras de las que se ven, sin código, listas ni tablas. Una más larga va entre los párrafos. En un teléfono, todas van entre los párrafos.

## Referencias rotas

La página comprueba cada `<T>`, `<Define>`, `<F>`, `<C>`… y dice el archivo y la línea de lo que no encaja:

```
contenido/v2/ambito-y-vida.mdx:71: <Define id="identificador">: no hay ningún término «identificador».
```

- Al publicar (`pnpm build`), una referencia rota detiene la construcción.
- Mientras escribes (`pnpm dev`, o `ESTRATOS_BORRADOR=1 pnpm build`), el capítulo se ve igual y la lista de lo que falta aparece encima del texto.
- Un `<T>` de un término que el plan encarga a otro capítulo no es un error aunque nadie lo haya escrito todavía. Su ficha dice qué capítulo lo explicará.

## Ver un capítulo de prueba

Sin tocar `contenido/`, con los de `pruebas/pagina/`:

```bash
ESTRATOS_CAPITULOS=./pruebas/pagina pnpm build
```

En un libro de prueba, los ejemplos de código que no existen dejan su hueco en vez de detener la construcción.

## Pasar de página

| Con | Qué hace |
|---|---|
| Esquinas y bordes de la hoja | Se coge y se lleva. Un toque la pasa |
| El dedo, en cualquier parte del texto | Lo mismo |
| `→` `←`, `AvPág` `RePág`, espacio | Una hoja |
| `Inicio` `Fin` | La primera y la última del capítulo |
| La rueda o el trackpad | Una hoja por empujón, dure lo que dure su inercia |
| Un enlace a otra parte del capítulo | La hoja que haga falta, de una vez |
| El tabulador | Entra por lo primero que se puede tocar en la página que se ve |
| `t` | Apaga o enciende la luz |

Pasada la última página se llega al capítulo siguiente. Con movimiento reducido, la página cambia sin doblarse.

## Poner algo que se toca dentro de una página

- `data-pieza` en lo que se arrastra o se maneja con flechas: ahí ni el dedo ni las teclas pasan la hoja. También vale `role="slider"`, `[popover]` y los campos de texto. Cualquier otro mando que use las flechas llama a `preventDefault()`. Con un `<dialog>` modal abierto, el libro no atiende ninguna tecla.
- `data-caja` en una lámina que ya escribe sus fuentes: las citas de dentro no se repiten al pie de la página.
- `data-a-sangre` en un bloque que ocupa la página entera: no lleva cabecera ni número encima.
- El alto del texto de una página es `var(--caja-alto)` y el ancho, `var(--caja-ancho)`. Un bloque que no se parte y mide más se corta.

El elemento `[data-libro]` avisa de lo que pasa. Los avisos no suben por el árbol: hay que escucharlos en él.

| Aviso | Cuándo | `detail` |
|---|---|---|
| `libro:antes-de-pasar` | Antes de levantar la hoja | `esperar(promesa)`: hasta 300 ms para recoger lo que esté abierto |
| `libro:pagina-quieta` | Al quedarse en una página | `paginas`: los números de las que se ven. `bloques`: qué páginas ocupa cada bloque del texto |

Entre uno y otro, el libro lleva `data-pasando`. Mientras la hoja está en el aire hay copias de la página sin `id`: no busques tus piezas por clase en todo el documento.

Si algo del texto cambia de tamaño (se abre un desplegable, aparecen nodos), el libro se vuelve a componer y sigue por la misma línea. Si solo se reescribe por dentro y mide lo mismo, no: repartir un capítulo largo cuesta más que un fotograma, y un simulador lo haría en cada paso. Por eso un dibujo que se mueve tiene que reservar su alto desde el principio. De esto se encarga `vigilar.ts`. Las animaciones van con `transform` y `opacity`, que no lo provocan.

## Una página sin hojas

Una página que no se puede repartir en hojas, como un mapa ancho, no usa `Libro.astro`. Pasa sus estilos a `Documento` y se desplaza de arriba abajo, con un enlace al índice general encima:

```astro
<Documento titulo="Mitos" estilos={[volumenesCss, mitosCss]}>
  <main id="texto" class="hoja" tabindex="-1">…</main>
</Documento>
```

`volumenes.css` trae el marco, los títulos y las listas de esas páginas. Las que llevan `Libro.astro` no ponen `estilos`.

## Lo que el libro recuerda

Las apuestas, las respuestas, si un ejercicio salió, los apartados leídos y la última página quedan en el navegador del lector. Un componente los guarda y los lee con `progreso`, de `#ui/armazon/progreso.ts`, y no tiene que conectar nada: lo hace `integraciones/progreso.ts` en todas las páginas.

Cada cosa se escribe dos veces. Primero en `localStorage`, en el acto, y luego en IndexedDB, que se descarga cuando hay algo que guardar o la página descansa. Cuando está en IndexedDB se borra de `localStorage`; si la página se cierra antes, se recoge la próxima vez. Si el navegador no deja ninguna de las dos, el libro funciona igual y lo dice una vez, al contestar algo.

Si IndexedDB no llega o no contesta en seis segundos, se trabaja sin ella. Lo que haya de otros días no se ve, y `progreso.completo()` da falso. Una respuesta que se escriba entonces se pone detrás de la que hubiera, sin borrarla. Con el capítulo abierto en dos pestañas, la que se vuelve a mirar lee otra vez lo guardado.

Un apartado cuenta como leído cuando se han tenido delante tres segundos todas sus hojas, seguidas. La última página se guarda al pasar la hoja, con el título que se tenía delante: si se corrige el capítulo, la cinta sigue llevando al mismo párrafo. Al volver, se abre por la portadilla y de ella cuelga la cinta. Entrar por un enlace a un apartado es venir a consultar algo, y no la mueve hasta que se lee un apartado entero más adelante.

## Para quien toca el libro

| Archivo de `src/ui/armazon/` | Qué lleva |
|---|---|
| `Documento.astro` | Lo común a todas: cabeza, tema y letra |
| `Libro.astro` y `libro.css` | El objeto: mesa, tapas, lomo, canto, uñas y medidas de la hoja |
| `Capitulo.astro` y `composicion.css` | Portadilla, índice y cómo se compone el texto |
| `libro.ts` | Contar páginas, ir de una a otra y volver a componer |
| `hoja.ts`, `calco.ts` | La hoja que se dobla y la copia de una página |
| `gesto.ts`, `mandos.ts`, `foco.ts` | El dedo y el ratón; el teclado y la rueda; el tabulador |
| `encima.ts` | Si hay un diálogo modal encima del libro |
| `adornos.ts` | Las notas de cada página |
| `lectura.ts` | Qué página fue la última, qué apartados se han leído y la cinta que lleva a donde se dejó |
| `progreso.ts`, `aviso.ts` | El almacén que usa cualquier componente, y el aviso que sale si el navegador no deja guardar |

Las cuentas que no necesitan navegador están en `#aplicacion/lectura/`: `paginas.ts`, `rueda.ts` para los empujones y `sitio.ts` para la dirección. La curva del papel y sus juntas están en `#dominio/papel/pasar.ts` y `juntas.ts`. Los cortes de renglón los evita `integraciones/renglones.ts` con las reglas de `#dominio/texto/uniones.ts`.

Los estilos van dentro del HTML. Sin JavaScript se lee, se navega y se imprime todo; los mandos que lo necesitan llevan `data-solo-js` y no aparecen. `libro.ts` avisa por el [canal de lectura](../adr/0015-dos-sentidos-de-lectura.md) cada vez que se llega a un apartado (`{ tipo: 'llegar', seccion: 'procesos#fork' }`).

Un capítulo se abre con menos de 60 kB de código. Lo que se toca suele pesar más que eso y estar muchas hojas más adelante, así que se pide cuando hay uno a una página de distancia. Para un elemento nuevo, su componente lleva esto en el `<script>`, en lugar de importar el código directamente:

```ts
import { traerAlAcercarse } from '#ui/armazon/al-acercarse.ts';
traerAlAcercarse('es-ejecucion', () => import('./cliente.ts'));
```

El que ocupa varias páginas cuenta en todas, y fuera del libro no se espera a nada. Quien toca antes de que haya llegado el código no pierde el toque: se guarda el último, con el sitio donde se dio, y se repite en cuanto hay quien lo atienda, si no se ha pasado la hoja. Por eso el elemento tiene que estar listo al acabar su `connectedCallback`.

Vale si el elemento mide lo mismo antes y después de despertar. Los Rayos X reparten sus renglones al hacerlo y cambian de alto, y por eso llegan con la página: si lo hicieran más tarde, se movería lo que se está leyendo. `pruebas/construccion/peso.prueba.ts` pesa los capítulos del libro recién construido y dice cuál se pasa y por qué archivos.

Las pruebas están en `pruebas/navegador/lectura.navegador.ts`. Construyen un capítulo y lo hojean en Chrome de 320 a 1920 px, con la letra al 200 %, sin JavaScript, con teclado, con el dedo y arrastrando la hoja. `paginas.navegador.ts` recorre tres capítulos del libro y falla si algo cerrado cae en dos páginas, si al abrirlo se mueve la hoja o si la dirección de una página lleva a otra. `programas.navegador.ts` pone todas las disecciones en un capítulo y falla si a un programa le falta una línea, si su título se queda solo o si una llave no abraza su pieza.
