# 0015. Dos sentidos de lectura y un solo lugar donde estás

**Estado:** aceptada · **Fecha:** 2026-12-16

## Contexto

El libro se puede leer en dos sentidos. Hacia arriba se sigue la historia: qué no se podía hacer, quién lo resolvió y qué problema trajo la solución. Hacia abajo se abre una construcción de hoy hasta ver su ensamblador, sus bytes y lo que hace con las cachés. El lector tiene que poder cambiar de sentido **en cualquier punto**.

Además hay muchas cosas en pantalla que hablan de lo mismo: el texto, la columna que lo acompaña, las láminas, el grafo de hitos, las fichas y el cajón de fuentes. Si cada una lleva su propia cuenta, se contradicen.

## Decisión

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../diagramas/dos-sentidos-oscuro.svg">
  <img src="../diagramas/dos-sentidos.svg" alt="Desde el apartado que se está leyendo se puede seguir en dos sentidos. Hacia arriba están los momentos históricos, los mitos y las obras. Hacia abajo, las láminas, los programas, los laboratorios y los rayos X." width="838">
</picture>

**El sentido sale de las conexiones** (`src/domain/conexiones/sentidos.ts`). Cada clase de elemento lleva a un sitio: los hitos, los mitos y las obras, a la historia; las láminas, los ejemplos, los laboratorios y los rayos X, a la máquina. `salidasDe` da, para un apartado y un sentido, lo que enlaza el propio apartado, lo que enlaza el resto de su capítulo y lo que trata de los mismos términos en otros sitios, en ese orden. Nadie escribe esas listas a mano.

**Un apartado sin salida es un defecto.** `seccionesSinSalida` los encuentra. Si ni el apartado ni su capítulo tienen nada que ofrecer en uno de los dos sentidos, el botón estaría ahí sin hacer nada. Que algo lejano comparta un término no basta: «byte» aparece en medio libro, y con eso ningún apartado quedaría nunca sin salida.

**Hay un solo estado de lectura** (`src/application/lectura/lectura-actual.ts`): el apartado que el lector tiene delante, el sentido, lo que está señalando y el camino de fichas abiertas. Es una máquina de estados pura, con siete sucesos posibles. Todos los componentes lo leen y lo cambian a través de un `CanalDeLectura`, sin conocerse entre sí. Al señalar una pieza en una lámina se ilumina la frase que la nombra, y al cambiar de sentido nadie pierde el sitio.

**Lo que recuerda el dispositivo** (`src/application/progreso/progreso.ts`) va aparte: apartados leídos, último punto de lectura, apuestas, ejercicios, notas y marcadores. Se guarda en el navegador del lector y no sale de él.

## Alternativas descartadas

- **Una página distinta para cada sentido.** Obliga a escribir dos veces lo mismo, o a que una de las dos se quede corta.
- **XState.** Para una máquina de siete sucesos sin estados anidados ni temporizadores, una función con un `switch` exhaustivo hace lo mismo, pesa cero y se prueba igual.
- **Estado global de React.** La página de lectura no lleva React.

## Consecuencias

Si un capítulo no declara con qué se relaciona cada apartado, la comprobación lo señala y hay que arreglarlo antes de publicarlo.
