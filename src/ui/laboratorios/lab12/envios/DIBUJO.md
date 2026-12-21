# Cómo se dibuja la mesa `envios`

Una lámina desplegable a doble página. Arriba está la máquina, con sus materiales; abajo, una tira de papel que se va imprimiendo mientras corre el programa. Cada trozo de datos es la misma cartulina en los dos sitios.

Todo lo que se ve sale de `motor.piezas(estado)` y `motor.examinar(estado, id)`. La vista no calcula ningún tiempo.

## Qué se ve

| Pieza | Qué es en el papel | Material | Dónde está |
|---|---|---|---|
| `procesador` | Una mano de cartulina que sostiene el listado del programa. El listado es una tira que sube una línea cada vez que se acaba una orden | papel | Izquierda, arriba |
| `orden-N` | Una línea del listado. La que se ejecuta lleva la mano al lado; las hechas quedan en gris | tinta | En el listado |
| `trozo-N` | Una cartulina con su número. Es lo que lleva la luz: una franja, de largo proporcional a sus bytes | papel, `dato` | Empieza en la memoria del ordenador |
| `trozo-N/ida`, `/calculo`, `/vuelta` | Un billete de tren pegado a la cartulina. Al encolarse, se despega y va a su stream | papel | Trozo, luego stream, luego motor |
| `stream-K` | Un cajón estrecho y largo donde los billetes hacen cola. Asoma del lateral de la GPU | cartón | Centro |
| `motor-de-ida`, `motor-de-vuelta` | Las dos mitades del conector PCIe, con sus contactos. Cada una mueve una cartulina a la vez | resina, oro | Entre el ordenador y la GPU |
| `sm` | El chip, con sus 36 SM en tres grupos de 12. Se encienden todos al calcular. El dibujo del chip es el mismo que use lab12a | silicio | Derecha |
| `buferes`, `bufer-N` | Dos bandejas de latón fijadas a la placa con un tornillo. Solo salen con memoria paginable | cobre | Entre la memoria y el conector |
| `trozo-N/ida/tramo-J` | La cartulina cortada en tiras de 1 MiB | papel, `dato` | Memoria, bandeja, conector, GPU |
| `reloj` | El borde de la tira del tiempo, con su regla | papel | Abajo, a todo lo ancho |

La memoria fijada lleva una chincheta en cada página y la paginable no lleva ninguna. Por eso el conector no la puede coger: sus páginas se mueven un poco solas.

### La tira del tiempo

Cuatro carriles, de arriba abajo: procesador, ida, cálculo y vuelta. Sale del plegado de la página a medida que pasa el tiempo.

- Cada operación deja su marca: un rectángulo de largo proporcional a sus nanosegundos, con el número del trozo. El tono distingue un trozo del siguiente, y el número lo dice también.
- El procesador deja cuatro tramas distintas: encolar (liso), copiar entre búferes (rayado), usar un resultado (punteado) y esperar (solo el contorno). Son tramas y no colores, para que se distingan sin color.
- Un hilo une el final de una operación con el principio de la siguiente de su stream. El hueco entre las dos es lo que tarda el motor en enterarse.
- Donde trabajan dos motores a la vez, el papel se oscurece por detrás. Con los tres, más.
- Un resultado usado antes de llegar deja la marca rota, con un desgarro en el papel.

En las escenas con dos historias salen dos tiras, una debajo de la otra y con la misma escala. La que acaba antes se corta en su final, y la diferencia se ve como papel que falta.

## Qué se puede tocar

| Gesto | Qué hace |
|---|---|
| Tirar de una cartulina que sigue en la memoria y soltarla en otro cajón | `{ tipo: 'mover', trozo, stream }` |
| Tirar de un billete que ya está en un cajón | Vuelve a su sitio, y se lee por qué no se puede |
| Clavar la tarjeta «esperar» entre dos líneas del listado | `{ tipo: 'esperar' }` |
| Tirar del borde de la tira hacia la derecha | `{ tipo: 'avanzar' }`, una vez por cada cosa que ocurre |
| Tirar hacia la izquierda | Vuelve atrás por la misma historia |
| Tocar una marca de la tira | Enciende su billete, su línea del listado y su motor, y abre su rótulo |
| Tocar un motor | Se abre: el conector enseña sus contactos y el chip, sus SM. Sale lo que lleva trabajado |
| Girar la rueda que hay junto a la memoria | Tamaño, de 64 KiB a 256 MiB (empieza la historia de nuevo) |
| Cortar o pegar cartulinas con la guía de corte | Número de trozos, de 1 a 64 (empieza de nuevo) |
| Poner o quitar las chinchetas | Memoria fijada o paginable (empieza de nuevo) |

Con teclado: flechas a los lados para avanzar y volver; tabulador para ir de pieza en pieza en el orden de `piezas(estado)`; intro para abrirla; con una cartulina elegida, las cifras del 1 al 8 la mandan a ese stream.

## Medidas

| | 1.440 px (doble página) | 320 px (una página) |
|---|---|---|
| Lámina | 1.232 × 640 | 288 × 460 |
| Máquina | 1.232 × 340 | 288 × 188 |
| Listado del programa | 300 × 340, 9 líneas a la vista, letra de 13 | Solapa de 288 × 120 que se levanta; 4 líneas, letra de 12 |
| Cartulina de un trozo | 72 × 44; con más de 12 trozos, 36 × 22 en montones de 8 | 32 × 24; con más de 6, un montón con su cuenta |
| Cajón de un stream | 180 × 28, separados 8 | 96 × 20, separados 6 |
| Conector, cada mitad | 120 × 150 | 40 × 72 |
| Chip | 210 × 210 | 72 × 72 |
| Tira del tiempo | 1.232 × 250, carriles de 44 separados 10 | 288 × 236, carriles de 40 separados 8 |
| Dos historias | dos tiras de 1.232 × 122, carriles de 24 | dos tiras de 288 × 118, carriles de 22 |
| Marca más estrecha | 3; las que miden menos se juntan en una trama con su cuenta | 3 |
| Zona que se toca | 44 × 44 como mínimo | 44 × 44 como mínimo |
| Rótulos | 15, a los lados, sin pisarse | 14, uno cada vez, debajo de la máquina |

La escala del tiempo es única en cada escena: el ancho de la tira entre el final más tardío de las historias. Con 64 trozos hay marcas de menos de un píxel; ahí se ve la trama con la cuenta («40 llamadas de 2,1 µs») y al tocarla se abre un aumento de esa parte, con su propia regla.

## Cómo se mueve

El tiempo de la animación es el de la simulación, encogido. El programa entero dura entre 6 y 12 segundos, y nada tarda menos de 160 ms en verse. Cuando dos cosas pasan a la vez se mueven a la vez, porque es justo lo que se está enseñando.

Con movimiento reducido, cada paso cambia de golpe y la tira aparece ya impresa hasta ahí.

## Los casos

Cada uno tiene su prueba en `src/domain/laboratorios/lab12/envios/`.

1. Un trozo, un stream: nada se solapa.
2. Varios trozos en un stream: lo mismo, con más llamadas.
3. Varios trozos en varios streams: se solapan hasta tres.
4. Más trozos que streams, y más streams que trozos.
5. Trozos tan pequeños que la GPU espera al procesador.
6. Una copia en cada sentido a la vez: la de vuelta va más despacio.
7. Memoria paginable que cabe en un tramo, en dos y en más de los que caben en los búferes.
8. Esperar en el bucle, al final, a cada evento y sin esperar.
9. Usar un resultado antes de que llegue, y el mismo programa con memoria paginable, que sale bien.
10. Mover un trozo antes de encolarlo, mientras se encola y después.
11. Meter una espera al principio, en medio y cuando ya ha terminado.
12. Un solo byte por trozo, y 256 MiB.

## Lo que se dice debajo

El pie de la lámina lleva siempre estas cifras del estado: el tiempo total, lo que ha trabajado cada motor y cuánto han trabajado a la vez. Y en qué máquina se midió, con el enlace a la medida.
