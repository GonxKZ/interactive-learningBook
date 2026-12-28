# La auditoría visual

`pnpm visual` abre cada página del sitio construido en Chrome, en ocho anchos, en los dos temas y en las condiciones que más descolocan una página (texto al 200 %, colores forzados, sin JavaScript, impresión), y busca defectos midiendo. No compara con capturas de referencia: pregunta al navegador dónde está cada letra, qué recorta cada contenedor y qué responde en cada punto, y mira los píxeles para el contraste.

Si encuentra algo, termina con código 1 y deja un informe con la imagen de cada defecto. Un aviso es un defecto hasta que se demuestre lo contrario: se arregla o se declara con su motivo, como se explica más abajo.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../diagramas/auditoria-oscuro.svg">
  <img src="../diagramas/auditoria.svg" alt="Cómo se buscan los defectos visuales. Una página de ejemplo con cinco: dos textos que se pisan, uno cortado, uno que casi no se ve, un botón demasiado pequeño para el dedo y una tabla que se sale por la derecha. La auditoría abre cada página en 27 condiciones, la recorre entera, la mide y deja un informe con la imagen de cada defecto." width="838">
</picture>

## Cómo se lanza

Primero hay que construir el sitio, porque se audita lo mismo que se publica:

```sh
pnpm build
pnpm visual                          # el sitio entero
pnpm visual laminas/lam-proceso      # solo las páginas cuya dirección contiene eso
pnpm visual --rapido laminas/        # cuatro condiciones, para el bucle de trabajo
pnpm visual --completo               # contraste en todas las condiciones y excepciones sobrantes
```

Cada filtro elige las páginas cuya dirección lo contiene, salvo que coincida entera con una, y entonces elige solo esa. Un filtro que no coincide con ninguna página es un error, para que una errata no dé un falso «ningún defecto».

| Opción | Qué hace |
|---|---|
| `--rapido` | 320 px claro y 1440 px oscuro con contraste, 768 px claro y 320 px con el texto al 200 % |
| `--completo` | Mide el contraste en todas las condiciones y, si no hay filtro, avisa de las excepciones del archivo que ya no perdonan nada |
| `--anchos 320,1440` | Solo esos anchos |
| `--temas oscuro` | Solo ese tema |
| `--condiciones 320-claro,impresion-claro` | Solo esas condiciones, por su nombre |
| `--raiz dist` | La carpeta del sitio construido |
| `--informe reports/visual` | Dónde se deja el informe |
| `--concurrencia 3` | Cuántas pestañas a la vez (de 1 a 8): la máquina es compartida |
| `--json` | Los hallazgos en JSON por la salida estándar |

El informe queda en `reports/visual/index.html`: cada hallazgo con su página, el selector de lo que está mal, las condiciones en que aparece y un recorte de la pantalla con los elementos señalados en magenta. Al lado, `informe.json` con lo mismo. La orden termina con 0 si no hay defectos, con 1 si los hay y con 2 si no ha podido auditar (no hay sitio construido, un filtro no coincide, el archivo de excepciones está mal escrito).

## Las condiciones

Cada página se mira en 27 condiciones:

| Condición | Anchos y temas |
|---|---|
| Normal | 320, 360, 390, 768, 1024, 1280, 1440 y 1920 px, en claro y en oscuro |
| Texto al 200 % | 320, 768 y 1280 px, en claro. Es lo que hace quien sube la letra en los ajustes del navegador |
| Movimiento reducido | 390 px en claro y 1280 px en oscuro |
| Colores forzados | 390 px en claro y 1280 px en oscuro, como el modo de alto contraste de Windows |
| Sin JavaScript | 320 px en claro y 1280 px en oscuro: lo que llega en el HTML tiene que bastar |
| Impresión | El área útil de un A4 con los márgenes de Chrome (717 × 1046 px), en claro y en oscuro, sin fondos salvo los marcados con `print-color-adjust: exact` |

El contraste se mide en 320 y 1440 px en los dos temas y al imprimir; con `--completo`, en todas menos con colores forzados. Antes de medir, la auditoría recorre la página de arriba abajo para que se hidraten las islas y carguen las imágenes perezosas, vuelve arriba, espera a que la red y las islas se calmen y termina las animaciones.

## Qué avisa y cómo se arregla

### Textos o controles que se pisan (`solape`)

Las letras de dos textos, o un texto y un control, ocupan el mismo sitio. Se mide la tinta de cada línea, no su caja: un título con el interlineado justo no avisa, porque sus líneas son del mismo bloque, pero un párrafo subido con un margen negativo encima de otro sí. En los dibujos cuenta igual: dos rótulos de un SVG que se montan son un solape.

Hay que dejar sitio a los dos: cambiar la disposición en ese ancho, partir el rótulo en dos líneas o moverlo. Encoger la letra no vale.

### Algo tapa un texto o un control (`tapado`)

Un elemento pintado encima oculta parte de un texto, o impide pulsar un control porque en su centro responde otra cosa. También avisa del texto que una barra fija o pegajosa tapa siempre, el que no queda a la vista en ninguna posición de desplazamiento: por ejemplo, el final de la página debajo de una barra inferior sin hueco reservado.

Lo que se superpone a la página va en `popover` o en `<dialog>`. Un adorno no lleva fondo donde hay texto. Para las barras fijas, reserva su altura con `padding` en el documento y con `scroll-padding` para los saltos a un ancla.

### Una línea del dibujo atraviesa un rótulo (`cruce`)

Un trazo, una flecha o el borde de una figura de un SVG pasa por las letras de un rótulo. No avisa si el rótulo tiene un halo del color del papel (`paint-order: stroke` con al menos 1,5 px de trazo) o una placa opaca entre la línea y él.

Mueve el rótulo o desvía el trazo. Si el rótulo tiene que ir sobre la línea, ponle halo o placa.

### Un texto se sale de su caja (`fuera-de-caja`)

El texto sobresale del recuadro, botón o etiqueta con fondo o borde que lo contiene. Pasa con anchos y altos fijos: lo que cabe con la letra normal deja de caber con el texto al 200 %. Al imprimir también aparece, porque desaparecen los fondos: una insignia que tapaba el borde de su tarjeta deja ver el borde atravesándola (`print-color-adjust: exact` conserva su fondo).

La caja tiene que crecer con su texto, sin anchos ni altos fijos, o el texto tiene que poder partirse (`overflow-wrap: anywhere` en palabras largas).

### Texto cortado (`recorte`)

Un contenedor que recorta (`overflow: hidden`, un SVG, un `clip-path` o `clip`) deja ver solo una parte del texto. También avisa del párrafo del que se ven las primeras líneas y las demás no, como el que tiene un alto fijo.

No avisa de lo que queda escondido del todo, porque así se esconden a propósito el texto para lectores de pantalla, un cajón cerrado o la diapositiva que no toca. Tampoco de lo que está dentro de un contenedor que se desplaza, porque el lector llega a ello.

Da al contenedor el tamaño de su contenido, o deja que se desplace (`overflow: auto`). En un SVG, el rótulo tiene que caber en el `viewBox`.

### Puntos suspensivos que esconden texto (`elipsis`)

El texto no cabe y el navegador lo acorta con «…» (`text-overflow: ellipsis` o `-webkit-line-clamp`). El lector no sabe qué falta.

Deja que el texto se parta. Si acortarlo es una decisión, declárala con `data-auditoria="permite-elipsis: motivo"` y ofrece el texto completo en otro sitio.

### La página se desplaza en horizontal (`desborde`)

Algo es más ancho que la ventana y la página entera se puede mover de lado. El aviso dice cuánto mide la página y nombra hasta cinco culpables: los que sobresalen sin que su padre lo haga, que son los que hay que arreglar.

Suele ser una palabra larga que no se parte, una tabla, un bloque de código o un dibujo de ancho fijo. Que se adapte, o que se desplace dentro de su propio contenedor con `overflow-x: auto`.

### Fuera de la ventana (`fuera-de-ventana`)

Una ficha, un menú, un panel o un texto queda en parte fuera de lo que se ve y no hay forma de llegar a ello. Es lo que pasa cuando un desborde se esconde con `overflow-x: hidden` en `html` o `body`: la página deja de moverse de lado, pero lo que sobraba sigue cortado por el borde.

Coloca el panel dentro de la ventana en todos los anchos; si no cabe, que ocupe la ventana y se desplace dentro. Para un texto, arregla el desborde de verdad en lugar de esconderlo.

### Contraste insuficiente (`contraste`)

Medido en los píxeles de la pantalla, sobre el fondo que de verdad hay detrás de cada letra, el texto no llega a 4,5:1, o a 3:1 si es grande (24 px, o 18,66 px en negrita). La auditoría hace dos capturas, una normal y otra con las letras transparentes, y de la diferencia saca qué píxeles son letra y qué fondo tienen detrás: vale igual con tramas, degradados, imágenes y texto dentro de un SVG. Da el contraste del 5 % de píxeles peor situados, así que una trama con rayas oscuras suspende aunque la mayor parte del fondo sea claro. Si el color que se ve no es el que declara el CSS (un texto con degradado, una transparencia), lo mide en los píxeles y lo dice.

Usa una pareja de colores de los tokens comprobada para ese fondo. Si debajo hay una trama o un dibujo, dale al texto un fondo propio.

### Texto que no se ve (`invisible`)

El texto está en la página y debería verse, pero en la captura no deja ni un píxel: tiene el color del fondo o algo lo tapa. Al imprimir es habitual: sin fondos, un texto blanco sobre un botón azul se queda blanco sobre el papel.

Busca qué hay encima o qué color tiene detrás. Para imprimir, conserva el fondo con `print-color-adjust: exact` o cambia el color en `@media print`. Si el texto es solo para lectores de pantalla, usa el patrón de texto oculto.

### Letra demasiado pequeña (`letra-pequena`)

El texto mide en pantalla menos de 11 px, contando lo que lo reducen los dibujos y las transformaciones: un rótulo de 12 en un SVG que se dibuja a la mitad mide 6.

Usa los tamaños de los tokens. En un dibujo que se reduce, el rótulo tiene que crecer en proporción o el dibujo dejar de reducirse.

### Líneas demasiado largas (`linea-larga`)

Un párrafo, un elemento de lista, una cita o un pie de figura tiene líneas de más de 80 caracteres y cuesta encontrar el principio de la siguiente. No cuenta el código, las tablas ni los dibujos.

Limita el ancho de la columna con `--ancho-prosa`.

### Zona táctil pequeña (`blanco-pequeno`)

La zona que responde al dedo mide menos de 44 × 44 px, o de 24 × 24 en las piezas de un dibujo (`data-pieza`). Se mide preguntando al navegador qué responde en cada punto, no con la caja del dibujo: un icono de 20 px con un seudoelemento que amplía su zona a 44 cumple. Los enlaces dentro de una frase y los controles deshabilitados están exentos.

Agranda la zona sensible con relleno o con un seudoelemento (`::before` con `inset` negativo), sin cambiar el dibujo.

### Zonas táctiles demasiado juntas (`blancos-juntos`)

Dos controles están tan cerca que es fácil pulsar el que no se quería. Sigue el criterio 2.5.8 de WCAG: un círculo de 24 px centrado en cada blanco pequeño no puede tocar otro blanco ni el círculo de otro blanco pequeño. A diferencia de WCAG, también cuenta entre enlaces de una misma línea dentro de una frase, porque dos llamadas a nota pegadas, como «¹²», no se pueden acertar con el dedo. De una línea a otra manda el interlineado.

Sepáralos al menos 24 px de centro a centro, o hazlos más grandes.

### Contenedor vacío (`vacio`)

Un título, un párrafo, un elemento de lista, una figura, un botón, un enlace o la raíz de un componente del libro (`data-lamina`, `data-laboratorio`, `data-instrumento`…) no tiene nada visible dentro.

Rellénalo o quítalo. Una figura vacía suele ser un componente que no ha llegado a dibujar.

### Imagen que no carga (`imagen-rota`)

Una imagen no se ha podido cargar o decodificar, y el lector ve un hueco.

Comprueba la ruta: tiene que salir de `direccionDe` o de un archivo que exista en `public/`.

### Dibujo con valores imposibles (`svg-invalido`)

Un atributo de un SVG o un estilo vale `NaN`, `undefined`, `Infinity`, `null` o algo que no admite, como un ancho negativo o un `viewBox` mal formado. También avisa si un valor sin calcular llega a la pantalla como texto: un rótulo de un SVG que dice «NaN», o un elemento cuyo texto entero es «undefined». Dentro de un código o de un énfasis no avisa, porque el libro habla de NaN.

Algún cálculo del dibujo ha fallado: busca de dónde sale ese valor. Si un rótulo nombra NaN a propósito, como en un dibujo de la coma flotante, declara `permite-svg-invalido` con su motivo.

### Referencia a algo que no existe (`referencia-rota`)

Un `href="#…"`, un `<use>`, un `url(#…)` en un relleno, un trazo, un recorte, una máscara, un filtro o un marcador, un `aria-labelledby`, `aria-describedby`, `aria-controls` u otro atributo que nombra un identificador, un `popovertarget` o un `<label for>` apuntan a algo que no está en la página.

Corrige el identificador o crea el elemento al que apunta.

### Salto de disposición (`salto`)

Algo cambió de sitio mientras la página cargaba o una isla se hidrataba, sin que el lector hiciera nada. Se mide el CLS de Chrome y cualquier salto de 0,001 o más avisa, con los elementos que se movieron.

Reserva el espacio desde el HTML: tamaños declarados en imágenes y dibujos, y la isla con la misma altura antes y después de hidratarse.

### Errores en la consola (`consola`)

La página escribió un error o un aviso en la consola, o lanzó un error sin capturar. Las peticiones fallidas no se repiten aquí: tienen su propio aviso.

Lee el mensaje: casi siempre señala el archivo y la línea.

### Petición fallida o a otro sitio (`peticion`)

Un recurso respondió con un error, no se pudo cargar o la página lo pidió a otro dominio. Durante la auditoría nada sale de la máquina: lo que va a otro sitio se corta y se avisa.

Todo lo que usa el libro se sirve desde el propio sitio. Corrige la ruta o trae el recurso a `public/`.

### Excepción mal declarada (`excepcion`)

Una excepción no dice su motivo, el motivo tiene menos de tres palabras, nombra una clase de defecto que no existe o, con `--completo`, ya no perdona nada.

Escríbela como `permite-<clase>: motivo`, o bórrala si el defecto ya no aparece.

## Excepciones

Lo normal es arreglar el defecto. Cuando el aviso señala algo hecho a propósito, se declara donde está, en el propio HTML, con un motivo que convenza a quien revise:

```html
<p class="titulo-corto" data-auditoria="permite-elipsis: el título completo aparece en la ficha al pulsarlo">…</p>
<g data-auditoria="permite-cruce: la flecha atraviesa el rótulo para unirlo a su pieza; permite-letra-pequena: el subíndice repite la etiqueta grande de al lado">…</g>
```

Cada permiso es `permite-<clase>: motivo`, separados por punto y coma, con un motivo de al menos tres palabras. Vale para el elemento que lo lleva y para todo lo que tiene dentro, y perdona un defecto si cualquiera de los elementos implicados está dentro de él. El aviso que se perdona es solo el de esa clase: si ese mismo elemento tiene otro defecto, se sigue avisando.

Lo que no tiene elemento propio (un mensaje de la consola, una petición) o lo que genera algo que no es del libro se declara en `herramientas/auditoria/excepciones.ts`:

```ts
{
  pagina: '/laboratorios/*',
  mensaje: 'texto que aparece en el aviso',
  defecto: 'consola',
  motivo: 'por qué se da por bueno, con al menos tres palabras',
  condiciones: ['320-claro'],
}
```

`pagina` es una dirección exacta o un prefijo que acaba en `*`. En lugar de `mensaje` puede ir `selector`, un selector CSS del elemento perdonado. `condiciones` es opcional. Con `pnpm visual --completo` sobre el sitio entero, una entrada que ya no perdona nada es un error: así el archivo no se llena de excepciones viejas.

## Lo que la auditoría no ve

Conviene saberlo para mirarlo a mano mientras tanto:

- Mide cada página tal como queda al cargar. Las piezas de una lámina, los pasos de un laboratorio o una ficha abierta solo se miden si están así al cargar.
- No recorre la página con el teclado ni mide el indicador de foco.
- El texto que ponen `::before` y `::after` y las viñetas de las listas no se miden como texto.
- Con colores forzados no mide el contraste: Chrome pinta el texto con el color del sistema aunque se le pida transparente, y sin una captura del fondo sin letras no hay forma de separarlas. El resto de comprobaciones sí se hacen.
- De `clip-path` solo entiende `inset()`; un recorte con `url(#…)` en un SVG no lo tiene en cuenta.
- Lo que se dibuja en un `<canvas>` no es texto para la auditoría.
- Las animaciones se miden terminadas, no a mitad.

## Cómo se prueba la propia auditoría

Los análisis son funciones puras sobre una instantánea de la página, y se prueban sin navegador en `herramientas/auditoria/nucleo/`. El medidor y la orden se prueban en Chrome con las páginas de `pruebas/navegador/auditoria/paginas/`:

- Cada página de `rotas/` tiene un defecto hecho a propósito y anuncia en su cabecera lo que la auditoría tiene que encontrar, por ejemplo `<meta name="auditoria-espera" content="consola, svg-invalido" />`. La prueba exige esas clases y ninguna más.
- Cada página de `correctas/` se parece a un defecto sin serlo (texto para lectores de pantalla, código que se desplaza, rótulos con halo sobre una línea, botones de icono con la zona ampliada, cabeceras pegajosas, contrastes justos) y no puede dar ningún aviso en ninguna de sus seis condiciones.

`pnpm navegador` las pasa todas. Si la auditoría da un aviso falso en una página del libro, la manera de arreglarlo es añadir aquí una página correcta que lo reproduzca, verla fallar y corregir el análisis. Si deja pasar un defecto, lo mismo con una página rota.

## Medir una sola cosa en GitHub

Un dibujo tarda varios minutos en medirse, y en una máquina con más gente trabajando puede pasar horas en la cola. GitHub lo mide aparte, en la rama que se le diga y sin abrir un PR:

```sh
gh workflow run medir.yml -f rama=feat/dibujo-de-la-dram -f cuales='ins-banco-de-dram:'
gh workflow run medir.yml -f rama=feat/disecciones -f archivos=disecciones.navegador.ts -f cuales='dis-bucle-de-euclides'
```

`cuales` es lo mismo que se le da a `playwright test --grep`. Si algo falla, las capturas quedan dos días en el archivo `fallos` de esa ejecución.

No sustituye a las comprobaciones del PR, que miran el libro entero.
