# Hacer una lámina que se levanta

En la página se ve un grabado. Al tocar una de sus piezas sale del papel, y debajo se lee todo lo que se sabe de ella. La razón de hacerlo así está en el [ADR 0017](../adr/0017-laminas-que-se-levantan.md). El ejemplo completo es `contenido/laminas/lam-organizacion-de-la-dram/`.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../diagramas/una-lamina-oscuro.svg">
  <img src="../diagramas/una-lamina.svg" alt="Cómo se hace una lámina. Los datos dicen qué piezas hay, cuánto miden y dónde van. Al construir el libro salen impresas como un grabado de líneas: aquí, un módulo de memoria. Cuando alguien toca una pieza, el mismo dibujo se levanta del papel y se separa en placa, chips y bancos. Al tocar fuera de ella, vuelve al papel." width="838">
</picture>

## Qué archivos lleva

| Archivo | Qué dice | Hace falta |
|---|---|---|
| `lamina.ts` | La anatomía: piezas, relaciones, recorridos y fuentes | Siempre |
| `montaje.ts` | Los sólidos de cada nivel, con sus medidas, y qué hay dentro de cuál | Para que se levante |
| `guion.ts` | En qué piezas se para, desde dónde se mira cada una y desde dónde se graba la estampa | Si no está, sale del montaje |
| `relatos.ts` | Lo que se lee de cada pieza | Si no está, sale de la anatomía |
| `casos.ts` | El estado de todo en cada paso de cada recorrido | Si no está, los recorridos van de pieza en pieza |

En el capítulo se pone como cualquier otra: `<Lamina id="lam-celda-dram" />`. Si tiene montaje, ocupa su propio pliego y se levanta. El texto que la nombra va antes o después, y el libro lo recoloca a su alrededor. En su página de la biblioteca sigue siendo la de siempre.

## Las formas

`src/domain/montaje/formas.ts` trae lo que casi todas las láminas necesitan. `lam-arbol-frente-a-orden` está hecha solo con ellas.

| Forma | Para qué |
|---|---|
| `tarjeta` | Una ficha con letra. Mide lo que pide su letra, así que no se sale |
| `cartela` | Un letrero inclinado hacia quien lee, con su pie. Para los nombres que se leen de lejos, que tumbados salen aplastados |
| `enCuesta` | Cualquier pieza ya hecha, apoyada en su borde de delante y vuelta hacia quien lee |
| `dePie` | Una placa a plomo, con la letra de frente, o echada un poco hacia atrás como un atril |
| `celdas` | Bytes, registros, las casillas de una cola, con lo que se escriba al pie de cada una |
| `bandeja` | El suelo de un grupo, a la medida de lo que lleva encima |
| `flecha` | Quién apunta a quién. Recogida, se queda en su principio, y al tenderse se la ve salir |
| `flechaConCodos` | Lo mismo, dando un rodeo: dobla en los puntos que se le digan, para no cruzar por encima de una letra |
| `sitiosDelArbol` | Dónde va cada nodo de un árbol sin que se pisen |
| `enFila`, `limites`, `caja`, `letra` | Lo de debajo, para lo que no encaje en lo anterior |
| `verTodo`, `conCamara` | La cámara más cercana desde la que se ve todo, en el teléfono y en el libro abierto |
| `pasosDe` | `estadoDelPaso` a partir de una lista de estados por recorrido |

Son un punto de partida. Una lámina de fichas sobre una bandeja se entiende, pero una que se parece a la cosa se recuerda: si tiene forma propia (un anillo, una escalera, un cajón que se abre), dásela con `caja`, `cilindro`, `vaso` e `hilo`. Los seis órdenes de `lam-arbol-frente-a-orden` son escaleras porque así se ve quién va primero.

La cámara se calcula una vez, con la lámina en reposo, y se usa la misma en todos los pasos. Si se calculara en cada uno, el dibujo daría saltos.

## Las paradas

Una parada es una pieza, el nivel en que está y una cámara. El orden de la lista es el del hilo que se lee debajo del dibujo, de fuera adentro.

- De una parada a la siguiente se baja un nivel como mucho. El lector sí puede saltar: el motor pasa por los de en medio.
- `ancla` es el punto de la pieza del que sale la línea de su nombre. Tiene que verse desde esa cámara, y no quedar detrás de otra pieza.
- `enLaEstampa` dice si su nombre se escribe en el grabado: `'siempre'`, o `'a-lo-ancho'` si en el teléfono no hay sitio. No hace falta que lo lleven todas: seis nombres alrededor de un dibujo se leen bien, y quince no.
- `poseEstrecha` es la cámara en una sola página. Ponla cuando la pieza sea alargada y en el teléfono se salga.
- `suelta` deja coger la pieza con la mano. Dice qué otras piezas de su mismo ejemplar van con ella y cuánto: `{ banco: 0.9 }` es un chip al que siguen sus bancos, un poco más despacio.
- Deja aire alrededor de la pieza. La lámina es tres veces más ancha que alta, y al filete hay que dejarle sitio.

El sitio de los nombres no se escribe. Lo busca `#dominio/libro/llamadas.ts`, en la estampa y con la lámina levantada, con tres reglas: la línea no pisa otra pieza, nada cruza el pliegue y ningún nombre tapa a otro. Una pieza puede tener debajo otra más grande, como un contacto sobre su placa, y esa sí se cruza. Si una vista está tan llena que no hay sitio limpio, se elige el que menos pisa; una prueba dice en qué paradas ocurre.

## Los relatos

Se escriben a mano, uno por pieza, también para las que no se dibujan (con `seVeEn` se dice cuál se mira mientras). Hay seis marcas:

| Se escribe | Qué hace |
|---|---|
| `[fila](fila)` | Lleva a otra pieza |
| `[sale en 13,75 ns](caso:leer-de-la-fila-abierta)` | Hace ocurrir un caso |
| `{rowhammer §2.1, p. 2}` | Cita de dónde sale lo que se acaba de decir |
| `*wordline*` | Una palabra en inglés |
| `` `free(p)` `` | Lo que se escribe tal cual, como el código |
| `‹está dentro de›` | Qué es para esta pieza la que se acaba de nombrar. La pone el programa cuando compone un relato con los datos, y a mano no hace falta |

Un relato está completo cuando contesta a cinco preguntas: qué es, de qué está hecha, qué la pone en marcha y qué provoca, qué puede ocurrirle en cada situación y qué pasaría si faltara. Todas las cifras llevan su cita o se pueden rehacer con las que la llevan.

No compongas frases con los datos de la ficha («Contiene a», «Depende de»). Se nota, y no explica nada.

`pruebas/laminas/relatos.prueba.ts` mira que no falte ninguna pieza, que los enlaces lleven a donde dicen, que a todos los casos se llegue desde alguna y que las citas sean de obras de la lámina. Las que todavía no tienen relatos están en su lista, `SIN_CONTAR`. Al escribir los de una se quita su renglón. En la misma prueba, `SIN_OCURRIR` lleva los pasos de láminas ya contadas en los que aún no pasa nada. Las dos listas solo pueden menguar.

## Los casos

`casos.ts` tiene una función, `estadoEn(caso, avance)`, que devuelve cómo está todo en un punto: `2` es el tercer paso, y `2,5`, a mitad del siguiente. Los estados salen de una fuente. Si algo se dibuja exagerado para que se vea, el texto del paso lo dice.

Los pasos se cuentan en `lamina.ts`, en `recorridos`. Tiene que haber una parada por paso, y una prueba lo comprueba.

En cada paso tiene que ocurrir algo, como que se mueva una pieza, cambie un número o se vacíe una casilla. Encender la que se nombra ayuda a encontrarla, pero no cuenta, porque el dibujo sigue diciendo lo mismo que antes. Si un paso solo puede mirar, `montaje.ts` explica por qué en `SIN_CAMBIO`, con el caso y el número del paso:

```ts
export const SIN_CAMBIO: SinCambio = {
  'leer/3': 'La orden viaja por los cables de la placa, que no están en el dibujo.',
};
```

Hay piezas en las que la luz es el dato, como los transistores de una celda de SRAM, que encendidos conducen. En esas encenderse sí cuenta, y `montaje.ts` lo dice en `LA_LUZ_ES`, una a una:

```ts
export const LA_LUZ_ES: LaLuzEs = {
  transistor: 'Encendido, deja pasar la corriente.',
};
```

Un programa no puede saber si el motivo es bueno. Por eso las dos tablas se escriben también en `pruebas/laminas/contrato.prueba.ts`, donde se ven todas juntas al revisar.

## Qué hay que mirar antes de darla por buena

- Que las líneas del grabado y las de la primera imagen del motor caen en el mismo sitio, en claro y en oscuro.
- Cada parada, en el libro abierto y en un teléfono de 320 píxeles de ancho.
- Lo mismo con el dedo, en un contexto con `hasTouch: true`: tocar cada pieza, llevarse una de lado y soltarla, y deslizar de arriba abajo, que es de la página.
- Que se llega a todo con el tabulador y se vuelve al papel con Escape.
- Que con menos movimiento se pasa por las mismas paradas.
- Que al imprimir salen el grabado y todos los relatos.
