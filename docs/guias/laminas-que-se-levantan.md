# Hacer una lámina que se levanta

En la página se ve un grabado. Al tocar una de sus piezas sale del papel, y debajo se lee todo lo que se sabe de ella. La razón de hacerlo así está en el [ADR 0017](../adr/0017-laminas-que-se-levantan.md). El ejemplo completo es `contenido/laminas/lam-organizacion-de-la-dram/`.

## Qué archivos lleva

| Archivo | Qué dice |
|---|---|
| `lamina.ts` | La anatomía: piezas, relaciones, recorridos y fuentes |
| `montaje.ts` | Los sólidos de cada nivel, con sus medidas, y qué hay dentro de cuál |
| `guion.ts` | En qué piezas se para, desde dónde se mira cada una y desde dónde se graba la estampa |
| `relatos.ts` | Lo que se lee de cada pieza |
| `casos.ts` | El estado de todo en cada paso de cada recorrido, si los hay |

En el capítulo se pone así. Lo que va dentro de la etiqueta es el texto que acompaña a la lámina, y ocupa la primera columna:

```astro
<Levantable lamina={lamina} guion={guion} relatos={RELATOS} obras={OBRAS} numero="7">
  <p>Los <Senala pieza="condensador">condensadores</Senala> de esa fila se vacían…</p>
</Levantable>
```

## Las paradas

Una parada es una pieza, el nivel en que está y una cámara. El orden de la lista es el del hilo que se lee debajo del dibujo, de fuera adentro.

- De una parada a la siguiente se baja un nivel como mucho. El lector sí puede saltar: el motor pasa por los de en medio.
- `ancla` es el punto de la pieza del que sale la línea de su nombre. Tiene que verse desde esa cámara, y no quedar detrás de otra pieza.
- `rotulo` es para la estampa. `en` dice dónde se escribe el nombre, en tantos por ciento del dibujo, y `enEstrecho`, dónde en el teléfono. No hace falta que lo lleven todas: seis nombres alrededor de un dibujo se leen bien, y quince no.
- Deja aire alrededor de la pieza. La lámina es tres veces más ancha que alta, y al filete hay que dejarle sitio.

## Los relatos

Se escriben a mano, uno por pieza, también para las que no se dibujan (con `seVeEn` se dice cuál se mira mientras). Hay cuatro marcas:

| Se escribe | Qué hace |
|---|---|
| `[fila](fila)` | Lleva a otra pieza |
| `[sale en 13,75 ns](caso:leer-de-la-fila-abierta)` | Hace ocurrir un caso |
| `{rowhammer §2.1, p. 2}` | Cita de dónde sale lo que se acaba de decir |
| `*wordline*` | Una palabra en inglés |

Un relato está completo cuando contesta a cinco preguntas: qué es, de qué está hecha, qué la pone en marcha y qué provoca, qué puede ocurrirle en cada situación y qué pasaría si faltara. Todas las cifras llevan su cita o se pueden rehacer con las que la llevan.

No compongas frases con los datos de la ficha («Contiene a», «Depende de»). Se nota, y no explica nada.

## Los casos

`casos.ts` tiene una función, `estadoEn(caso, avance)`, que devuelve cómo está todo en un punto: `2` es el tercer paso, y `2,5`, a mitad del siguiente. Los estados salen de una fuente. Si algo se dibuja exagerado para que se vea, el texto del paso lo dice.

Los pasos se cuentan en `lamina.ts`, en `recorridos`. Tiene que haber una parada por paso, y una prueba lo comprueba.

## Qué hay que mirar antes de darla por buena

- Que las líneas del grabado y las de la primera imagen del motor caen en el mismo sitio, en claro y en oscuro.
- Cada parada, en el libro abierto y en un teléfono de 320 píxeles de ancho.
- Que se llega a todo con el tabulador y se vuelve al papel con Escape.
- Que con menos movimiento se pasa por las mismas paradas.
- Que al imprimir salen el grabado y todos los relatos.
