# Cómo está dibujado `lab02/canal`

## La idea

El cauce y el cuadro de instrucciones por ciclos son el mismo dibujo. Las cinco etapas van de arriba abajo, cada una en su carril hundido en el papel, y la ficha de una instrucción baja de carril en carril con cada golpe de reloj. A la izquierda queda la huella de los ciclos anteriores, una casilla por etapa y ciclo. Quien ha mirado diez ciclos ha visto dibujarse el cuadro de los libros.

Un hueco se ve porque hay un hueco: una ficha rayada que baja con las demás y ocupa su sitio en la huella. La trama dice por qué se abrió.

| Causa | Trama |
|---|---|
| Un dato que falta | puntos |
| Una carga que se usa justo después | puntos dobles |
| Un salto | rayas |
| Una memoria para dos | cuadrícula |

## Qué es cada cosa

- **Las etapas** (`etapa-if` a `etapa-wb`). El carril. La ficha que tiene dentro es `inst-3` o `burbuja-1`, y sus operandos, `inst-3/a` y `inst-3/b`.
- **Las compuertas** (`entre-if-id`…). Una tira de papel que cruza de carril a carril, con lo que guarda escrito a la derecha.
- **Los atajos** (`adelantamiento`). Dos cables por la derecha, de su compuerta a la ALU. El que se usa se pone grueso y el dato viaja por él. El valor que se leyó en ID sigue escrito en la ficha, tachado, al lado del que se usa.
- **La cinta** (`salida` y `burbujas`). Un sello por cada instrucción que ha terminado, por cada una que se tiró, tachado, y por cada hueco que ha pasado por WB.
- **Los registros** (`reg-x-5`) **y la memoria** (`mem-2000`). El número en un círculo es la instrucción que va a escribir ahí.

El número de una instrucción es el mismo sello en todas partes: en su ficha, en la huella, en la cinta y en el registro que la espera.

## Medidas

El dibujo mide siempre lo mismo mientras avanza la historia. El alto de una etapa sale del sitio que deja la página, entre 33 y 64 px, y el de las compuertas, del de las etapas. Por debajo de 25 rem los registros y la memoria van debajo. Por encima van a la derecha, y la huella enseña más ciclos cuanto más ancha es la hoja.

Con la letra al 200 % y en 320 px el dibujo no cabe entero y se desliza por dentro.

## Las cuentas

`geometria.ts` calcula la huella, los cables y los apuntes de los registros a partir del estado, sin nada de pantalla, y tiene sus propias pruebas. `viajes.ts` dice qué dato va de dónde a dónde en cada ciclo.
