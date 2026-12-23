# Cómo se dibuja `lab10/componentes`

Las mismas entidades, guardadas en dos muebles. Arriba, cinco ficheros, uno por componente. Abajo, unas bandejas, una por combinación. Se le pone veneno a una entidad: arriba cae una ficha en su fichero; abajo, la fila entera sale de una bandeja y se va a otra. Se entiende sin leer nada.

## 1. La página, en reposo

1. **Las entidades**, en una fila de resguardos numerados, como los de un guardarropa. No tienen nada dentro: solo el número, y en pequeño, la generación.
2. **Los conjuntos**: cinco ficheros en fila. En cada uno, las fichas van seguidas y sin huecos, con el número de su entidad y su dato. Delante de cada fichero hay una regleta con una ranura por entidad, que dice en qué lugar está la ficha. Las ranuras vacías se ven.
3. **Las tablas**: una bandeja por combinación, con el nombre de lo que tienen («posición + vida»). Cada entidad es una tira cruzada con sus componentes a la misma altura en cada columna.
4. **La consulta**, al margen: una tarjeta con lo que pide y la lista de bandejas que le sirven.

Lo que ocupa cada ficha es su ancho: 4 bytes son 6 px. Un dibujo de 16 bytes mide 24 px y uno de 64, 96. Al agrandar el dibujo, las tiras de abajo crecen y las fichas del veneno, no.

## 2. Las cosas que salen del papel

| `id` del sólido | `pieza` | Forma y material |
|---|---|---|
| `resguardo-7` | `entidad-7` | `hoja` de `carton` con un agujero |
| `fichero-vida` | `dispersos/vida` | cajón de `papel` plegado, sin tapa |
| `vida-de-7` | `dispersos/vida/lugar-N` | `hoja` de `carton`; el `id` es de la entidad, y así la ficha viaja al cambiar de lugar |
| `regleta-vida` | `dispersos/vida` | `hoja` con una ranura por entidad |
| `bandeja-2` | `tabla-2` | cajón de `papel` plegado, con su etiqueta |
| `tira-7` | `tabla-2/fila-N` | `hoja` de `papel` del ancho de la fila; el `id` también es de la entidad |
| `valor-7-vida` | la fila | `caja` de `dato`, `luz` 1 al copiarse |
| `cinta` | `grupo` | `hoja` de color que abraza las primeras fichas de los ficheros del grupo |
| `apunte-1` | `apunte-1` | `hoja` pequeña, escrita a lápiz |

El dato que se copia es lo que tiene luz. Al lado de cada mueble hay una tira de papel que crece con cada byte copiado, a la misma escala en los dos.

## 3. Qué pasa en cada orden

- **Poner.** Arriba, la ficha entra al final y se marca su ranura. Abajo, la tira sale de su bandeja con todos sus valores encendidos, cruza y entra al final de otra. Después, la última de la bandeja de antes baja a tapar el hueco. Son dos movimientos seguidos, no a la vez: el segundo es el que se olvida.
- **Quitar.** Arriba, la ficha sale, queda el hueco y lo tapa la última. Abajo, otra mudanza.
- **Con grupo.** Al poner, la ficha entra primero al final, como siempre, y después la entidad pasa delante en los tres ficheros a la vez y la cinta se corre una ficha. Al quitar es al revés: antes de nada cambia su sitio con la última de dentro, y luego sale.
- **Crear y destruir.** Arriba se mueven todas sus fichas a la vez, y abajo, su tira. El resguardo vuelve al gancho. El siguiente que nace coge el último que se colgó, con la generación cambiada.
- **La consulta.** Un dedo de papel recorre los dos muebles. Arriba, en cada parada, va a mirar la regleta de los demás ficheros: la ranura llena contesta que sí y la vacía, que no. Abajo pasa por las bandejas de su lista sin preguntar nada.
- **Una ráfaga** no se dibuja cambio a cambio. Se ve cómo queda todo y cuánto han crecido las dos tiras de bytes.

## 4. Qué se toca y todos sus casos

**Un resguardo** enciende todo lo suyo: arriba, una ficha en cada fichero, a alturas distintas, y abajo, una sola tira.

| Caso | Qué se ve |
|---|---|
| Con varios componentes | Hilos a cada ficha y uno a su tira |
| Sin ninguno | Ninguna ficha, y su tira en la bandeja «sin nada», con solo el número |
| Índice libre | El gancho vacío, con la generación que llevará el siguiente |
| Reciclado | La generación, corregida a lápiz encima de la de antes |

**Una ficha** se puede tirar fuera (quitar el componente) y una de la reserva se puede dejar caer en un fichero (ponerlo). Si ya lo tiene, no entra, y se dice por qué.

| Caso | Qué se ve |
|---|---|
| Era la última | Se acorta el fichero y no se copia nada |
| Estaba en medio | La última tapa el hueco y su ranura cambia de número |
| Era del grupo | La cinta se encoge primero |
| La única | El fichero se queda vacío. La regleta sigue midiendo lo mismo |

**Una bandeja**: qué tiene, cuánto pesa cada tira y si está en la lista de la consulta. Casos: con tiras, vacía (se queda, con su etiqueta), recién creada, la de «sin nada».

**Una ranura de la regleta** lleva a su ficha. Vacía, dice que esa entidad no lo tiene y que la ranura cuesta 4 bytes igual.

**Un apunte** se usa: el hilo va al gancho con ese número y se comparan las dos generaciones.

| Caso | Qué se ve |
|---|---|
| Sigue la misma | Coinciden. El hilo llega |
| No hay nadie | El gancho está vacío |
| Hay otra, con generación | No coinciden, y el hilo se queda en el aire |
| Hay otra, sin generación | El hilo llega a quien no es |
| La generación ha dado la vuelta | Coinciden y no es la misma. El apunte y el resguardo dicen lo mismo, y la nota al margen cuenta quién era |

## 5. Cada escena

| Escena | Qué se tiene que recordar |
|---|---|
| `la-mudanza` | Una ficha que cae, y una tira entera que cruza la página con otra detrás tapando su hueco |
| `consultar-tres-a-la-vez` | El dedo yendo a preguntar, y con la cinta, sin preguntar |
| `mil-cambios-por-fotograma` | Las dos tiras de bytes. La de abajo se sale de la página y se pliega |
| `cada-una-distinta` | Dos bandejas llenas frente a ocho casi vacías |
| `quien-queda-vivo` | El hilo del misil que se queda en el aire, y el que llega a quien no es |
| `la-generacion-da-la-vuelta` | El 0 que vuelve a salir debajo del tachón |
| `libre` | Todo se toca. La reserva de fichas y de resguardos está al margen |

## 6. Tamaños

- **Página ancha:** ficheros en fila, de 96 px cada uno, y debajo las bandejas en dos columnas. Con 40 entidades, una ficha mide 4 px de alto. Con dos historias, cada una en su página de la doble.
- **Teléfono:** los ficheros se solapan como naipes y asoma de cada uno su borde; el que se toca pasa delante. Las bandejas, una debajo de otra, con las vacías reducidas a su etiqueta.
- **Sin movimiento:** un hilo a lápiz de donde estaba a donde está, con los bytes escritos encima.
- **Lector de pantalla:** cada fichero y cada bandeja es una tabla. Los cambios se leen con la narración del motor.

## 7. Una prueba por caso

- cada ficha y cada tira conserva su `id` mientras viva su entidad;
- las fichas de un fichero no dejan huecos en ningún paso;
- las primeras fichas de los ficheros del grupo son de las mismas entidades y en el mismo orden;
- la tira de bytes mide lo que dice el motor, a la misma escala en los dos muebles;
- con ocho bandejas y 40 entidades nada se sale de la página en los dos anchos;
- cada caso de este documento sale en algún paso de alguna escena o se puede alcanzar en `libre`.
