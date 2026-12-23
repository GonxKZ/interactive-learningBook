# Cómo se dibuja `lab03/traduccion`

Es una lámina de papel que cabe en la página del libro. De arriba abajo va en el orden en que mira el procesador: la dirección, lo que recuerda el núcleo, las tablas y el marco.

## La idea

**La dirección es una tira de papel perforada: agujero es uno.** Al usarla se corta en sus trozos. Cada índice se va de la tira y se coloca en su tabla, en el sitio del número de la línea que elige; en la tira queda el hueco, con el borde a rayas. La línea dice un número de marco, y justo debajo, en la misma vertical, está ese mismo número: es el de la tabla siguiente, que se desdobla desde ahí. Un hilo corto une los dos. El último marco está en la hoja de abajo, y el desplazamiento se pega a él: `abc` y `010` son la dirección física `0xabc010`, que se lee justo debajo. Los trozos son siempre los mismos papeles; nunca se copia uno.

**Lo que se ahorra se ve en lo que no se abre.** Si la TLB acierta, un hilo sale de su tirita, baja por el margen y pasa de largo por las cuatro tablas, rayadas y con «sin abrir», hasta el marco. Los índices ni siquiera se mueven de la tira. Arriba a la derecha queda la cuenta a lápiz: una columna por acceso, con un palito lleno por línea leída, uno hueco por línea ahorrada y, al pie, un punto si ha llegado al dato o un aspa si ha acabado en una excepción.

El color de los datos es para lo que se está usando o acaba de cambiar.

## Qué hay en la lámina

| Pieza | Cómo se ve |
|---|---|
| `direccion` | La dirección escrita. La tira va debajo. |
| `direccion/indice-0`…, `/desplazamiento`, `/altos` | Un trozo, con sus agujeros y su número: los índices en decimal, que es como se numeran las líneas, y lo demás en hexadecimal. |
| `cuentas` | Los palitos y el total de líneas leídas. |
| `nucleo-0`, `/tarea`, `/registro`, `/avisos` | El renglón del núcleo: qué proceso corre, qué está haciendo, dónde empiezan sus tablas y si le ha llegado algún aviso. El registro del núcleo que se mira va encima de las tablas, con su número en la vertical de los marcos, y los de los demás, al final de ese renglón. |
| `nucleo-0/tlb-1`, `/tlb-2` y sus entradas | Una fila de huecos con tiritas: arriba la letra del proceso, si hay más de uno, con el tamaño si la página es grande; en medio el final del número de página y debajo el marco. La última usada va a la izquierda, y la de la derecha es la que se olvidará; cuando se olvida, se cae. |
| `nucleo-0/niveles` y sus entradas | Las tablas por las que puede empezar. |
| `tabla-1000` | Un cuaderno abierto por una línea. La raya del canto dice a qué altura de las 512 está. |
| `tabla-1000/linea-170` | El número de la línea, el marco al que lleva y sus bits. Las demás líneas escritas asoman como uñas al lado del nombre, y las otras tablas del mismo nivel, como lomos. Si son más de tres, los lomos van en un renglón suyo. |
| `…/bit-rw`… | Un ojal con lo que vale, siempre en la misma columna: el permiso de escritura se lee de arriba abajo. Redondo si deja pasar y cuadrado si estrecha el paso; el que ha parado el acceso va relleno. |
| `ram/marco-abc` | Una hoja con su número y su dueño. La que se está usando está abierta, con su contenido. |

Una marca en el margen señala lo siguiente que va a mirar el núcleo.

## Qué se toca

Todo abre su nota. Además:

- En `nueve-nueve-nueve-nueve-doce` y en `libre`, un agujero de la tira cambia ese bit de la dirección.
- En `libre`, un ojal cambia ese bit de la línea. La TLB no se entera, y por eso puede seguir yendo al marco de antes.
- En `libre` se elige también la primera dirección, cuánto cabe en cada TLB y si hay avisos y números de proceso, y se le puede mandar al núcleo que lea, escriba, cambie de proceso, quite la página o vacíe la TLB.

## Según el sitio

- **Desde 26 rem**: dos columnas, con el núcleo a la izquierda y las tablas y el marco a la derecha.
- **Menos**: una sola columna.
- **Menos de 17,25 rem, con más de seis bits** (Sv39 y AArch64): los bits bajan a un renglón suyo, cada uno con su nombre encima.
- **Hasta 13 rem** (letra al 200 % en un teléfono): todo se parte en renglones y el trozo se queda en el del nombre de la tabla.
- **De lejos** (`tablasPorDentro: false`): un renglón por tabla, sin bits. Es para las escenas en las que se cuenta cuántas tablas se abren, no qué hay dentro.

Si no cabe a lo alto, la lámina se desplaza por dentro, la dirección se queda arriba y se va sola a donde está pasando algo. En papel sale entera.
