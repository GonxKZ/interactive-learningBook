# La simulación de partículas

El primer capítulo empieza con una caja de papel, con diez casillas en fila y cuatro partículas que no se estorban (`ins-particulas-en-papel`). Esta es la que viene después. Tiene dos dimensiones, las partículas se empujan y llega hasta la GPU en el último volumen. De un capítulo a otro es siempre la misma. Cuando uno cambia la disposición en memoria, reparte el trabajo entre ocho hilos o usa dieciséis carriles, el resultado tiene que seguir siendo el mismo bit a bit, y eso se demuestra comparando dos huellas.

Aquí están las reglas. Cualquier programa que las siga escribe los mismos bytes.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../../diagramas/particulas-oscuro.svg">
  <img src="../../diagramas/particulas.svg" alt="La simulación de partículas del libro. Un solo modelo, escrito en TypeScript para verlo por dentro, en C y C++ con once versiones cada vez más rápidas, y en CUDA para la tarjeta gráfica. Al comparar cómo queda cada partícula, todas tienen que dar la misma huella." width="838">
</picture>

## El modelo

Todos los números son `float` (binario32 de IEEE 754).

| Constante | Valor | Por qué ese |
|---|---|---|
| `DENSIDAD` | 4 | Partículas por unidad de superficie. Con más partículas crece la caja, y cada una sigue teniendo las mismas vecinas. |
| `RIGIDEZ` | 64 | Lo fuerte que se empujan dos partículas. |
| `GRAVEDAD` | 1 | Hacia abajo, que es hacia `y = 0`. |
| `DT` | 1/128 | Lo que dura un paso. Es una potencia de dos, así que multiplicar por él no redondea. |
| Radio de corte | 1 | Dos partículas se empujan si `r² < 1`. |

La caja es el cuadrado `[0, L] × [0, L]`, con `L = sqrtf((float)N / 4.0f)`. Caben de 1 a 2²⁴ partículas; hasta ahí, `(float)N` es exacto.

La rejilla tiene `max(1, (int)L)` celdas por lado. Todas miden 1, menos las últimas, que llegan hasta la pared. La celda de una partícula sale de quitarle los decimales a `x` y a `y`, y las que la pueden empujar están en esa celda o en las ocho de alrededor.

### La partida

Los números al azar salen de `mulberry32`, el generador de `#dominio/azar/azar.ts`, con la semilla como estado inicial. Cada tirada da un `float` en [0, 1): los 24 bits altos divididos entre 2²⁴. Cada partícula gasta cuatro, en este orden: `x = u·L`, `y = u·L`, `vx = u − 0,5` y `vy = u − 0,5`.

### Un paso

1. Repartir. Se cuentan las partículas de cada celda, se acumulan las cuentas y se copian las partículas a su sitio. El reparto es estable: dentro de una celda conservan el orden que traían.
2. Sumar las fuerzas. Cada partícula empieza con `fx = fy = 0` y recorre las nueve celdas por filas, de abajo arriba, y cada fila de izquierda a derecha. Por cada vecina `j` distinta de ella:

   ```c
   float dx = xi - xj, dy = yi - yj;
   float r2 = dx * dx + dy * dy;
   if (r2 < 1.0f) {
       float w = 1.0f - r2;
       float f = RIGIDEZ * w * w;  // primero RIGIDEZ * w
       fx = fx + f * dx;
       fy = fy + f * dy;
   }
   ```

3. Mover. Primero la velocidad y después la posición, con la velocidad nueva:

   ```c
   vx = vx + fx * DT;
   vy = vy + (fy - GRAVEDAD) * DT;
   x = x + vx * DT;
   y = y + vy * DT;
   ```

   En cada eje, si la posición es menor que 0, cambian de signo la posición y la velocidad. Después, si es mayor que `L`, pasa a ser `(L + L) - x` y la velocidad cambia de signo.

### Lo que cambia los bits sin que se note

`(a + b) + c` y `a + (b + c)` no siempre dan el mismo `float`. Por eso el orden en que se recorren las celdas y el reparto estable forman parte del modelo.

Lo mismo pasa entre un paso y el siguiente. Si un programa mueve las partículas agrupadas por clase y las deja así, la huella del primer paso es la correcta y la del segundo ya no: el reparto las encuentra en otro orden y las fuerzas se suman en otro orden.

El compilador también puede cambiarlos. En C y C++ hay que compilar con `-ffp-contract=off`, y en CUDA con `--fmad=false`. Si no, junta `a * b + c` en una instrucción que redondea una sola vez, y lo hace en unas versiones y en otras no. `-ffast-math` está prohibido.

### Hasta dónde aguanta

Los empujones añaden un poco de energía en cada paso, y la caja se calienta. Con 16 partículas y cinco semillas, la energía cinética media en el paso 10 000 es entre 1,4 y 2,4 veces la del paso 1000. En el 100 000 es más de veinte veces mayor. Entre el paso 600 031 y el 1 024 260, según la semilla, alguna partícula ya recorre más de un lado de la caja en un solo paso, un rebote no basta y se sale.

Las huellas siguen coincidiendo, porque todas las versiones cuentan a la que se ha salido en la celda de la pared. Lo que ya no se parece a nada es el dibujo. Una animación que no se para tiene que volver a empezar mucho antes: a 60 pasos por segundo, 100 000 son 28 minutos.

## El volcado y la huella

Para comparar dos cajas se escribe una línea por partícula, por orden de identificador, con los bits de `x`, `y`, `vx` y `vy` en hexadecimal:

```text
0 3e86bf03 3b972996 bed53263 3f21f796
1 3eef62da 3f0c1a97 3cea1d20 3e924102
2 3ee80e7f 3f1456be beb5a383 be680ba9
3 3f685fa7 3ed161b3 3f0c3386 3dc33ede
```

Son cuatro partículas después de un paso, con la semilla 0. La huella es el SHA-256 de ese texto.

| Partículas | Pasos | Semilla | Huella |
|---|---|---|---|
| 1 | 10 | 2026 | `07b1d332a2fe27377236426693c78d7a4d7824f56278ec6002997c9946f9ee7b` |
| 4 | 0 | 2026 | `ab750ddf285c0af45effc95076d90c136ee07fdaf7691495beb1703c6426b212` |
| 16 | 10 | 2026 | `4eed0e45b75b853451e4ed74e1ac148f271e8956f7eb5c8f60d19f0dbb39342b` |
| 64 | 20 | 2026 | `b424599bc0337bca478f57242a747f36d6052875a6c3c4214c98d3fd9c91bba0` |
| 4096 | 100 | 2026 | `a9045e7c602e54024c5229d7d4fa7b1d3642f290700b121ddb4d8e64fb687472` |
| 16 384 | 100 | 2026 | `ed00f6d6784bc9cbbf54e72f40bb3d7ae24eb12314929dcc6546d0d12d79b6dd` |

La de referencia es la de 4096 partículas. Si el compilador junta multiplicación y suma, sale `0d29c14e…`. A GCC hay que darle `-ffp-contract=fast` y decirle que el procesador tiene esa instrucción (`-march=znver4`). Sin `-march` no puede usarla, y sale la de referencia.

## Quién lo calcula

| Dónde | Para qué |
|---|---|
| `ejemplos/particulas/modelo/particulas.c` | La versión de referencia, en C, con sus regiones para enseñarla por trozos. |
| `#dominio/particulas/modelo.ts` | El mismo modelo en TypeScript, para leer un paso por dentro: la rejilla, cada empuje, cada rebote. |
| `#dominio/particulas/bufer.ts` | Las mismas cuentas sobre memoria plana, para mover miles de partículas en la pantalla. |

En TypeScript cada operación pasa por `Math.fround`. El resultado es el de `float` porque los 53 bits de precisión de un `double` llegan a 2·24 + 2, y con esa holgura redondear dos veces una suma, un producto, una división o una raíz da lo mismo que redondear una.

```ts
import { avanzar, crearEstadoInicial, huellaCanonico } from '#dominio/particulas/modelo.ts';

const caja = avanzar(crearEstadoInicial(4096, 2026));
caja.particulas; // las partículas, en el orden en que están en memoria
caja.rejilla?.histograma; // cuántas había en cada celda al empezar el paso
huellaCanonico(caja.particulas);
```

```ts
import { avanzarBufer, crearBufer, particulasDelBufer } from '#dominio/particulas/bufer.ts';

const bufer = crearBufer(crearEstadoInicial(10_000, 2026));
avanzarBufer(bufer); // cambia el propio búfer
particulasDelBufer(bufer);
```

## Las versiones de CPU

Están en `ejemplos/particulas/cpu/`. Cada una es un programa que cambia una sola cosa de la anterior, y todas se usan igual: `./p3 4096 100 2026`, con el número de hilos detrás en P8 y P9. Las demás no lo admiten.

| Archivo | Qué cambia | Sus bits |
|---|---|---|
| `p0.cpp` | Todos contra todos. | Los suyos: nunca ordena, y suma los empujes en el orden en que nacieron las partículas. |
| `p1.cpp` | Rejilla: cada partícula mira nueve celdas. | La referencia. |
| `p1p.cpp` | Un desvío: cada partícula en su propio trozo de memoria. | Los de P1. |
| `p2.cpp` | Lo que usa el cálculo (20 bytes) separado de lo que solo usa el dibujo (44). | Los de P1. |
| `p3.cpp` | Un array por campo. | Los de P1. |
| `p4.cpp` | Sin saltos: se calcula siempre, y lo que no vale se multiplica por cero. | Los de P1. |
| `p5.cpp` | Vectorizada por el compilador, sobre las partículas de una celda. | Los de P1. |
| `p6.cpp` | AVX-512 a mano. `p6-portable.cpp` usa `std::experimental::simd`. | Los de P1. |
| `p7.cpp` | Bloques de dieciséis partículas. | Los de P1. |
| `p8.cpp` | Entre varios hilos. | Los de P1, con cualquier número de hilos. |
| `p9.cpp` | Entre varios hilos y con AVX-512. | Los de P1, con cualquier número de hilos. |
| `p10.cpp` | Otro desvío: cada pareja se calcula una vez, y se miran cinco celdas en lugar de nueve. | Los de P1, con un hilo. |

P5, P6, P7 y P9 llevan una partícula en cada carril y dejan quieta a la vecina, así que cada una suma sus empujes en el mismo orden que antes. Poner las vecinas en los carriles obligaría a sumar dieciséis números al final en otro orden, y los bits cambiarían.

A cambio, casi todos los carriles van apagados. En una celda hay unas cuatro partículas, y son las que se calculan a la vez: de los dieciséis carriles, en P6 y P9 trabajan cuatro de media. En P7 son 3,4, porque una celda puede caer en dos bloques. GCC hace tres bucles para P5, de dieciséis, de ocho y de cuatro partículas, y el de dieciséis no llega a entrar: con 4096 partículas, la celda más llena de la partida tiene 11. Quien espere que P6 tarde dieciséis veces menos que P4 no lo va a ver.

P4 se compila con `-fno-tree-vectorize`. Al quitar los saltos, GCC empieza a juntar cuentas en registros anchos, y no se sabría qué parte de la mejora es de cada cosa. Con la sintaxis `cuenta ? a : b` el salto no se va: GCC 15 lo vuelve a poner. En un predictor simulado (Cachegrind, 4096 partículas, 20 pasos), P3 falla 2 083 075 saltos y P4 802 637. Escrita con `?`, P4 fallaba 1 945 784.

Lo que comparten está en `comun.hpp` (constantes, partida, volcado y reloj), `rejilla.hpp`, `columnas.hpp`, `avx512.hpp` y `en-paralelo.hpp`. Con `medir` como último argumento, cada programa escribe diez tiempos en nanosegundos por partícula y paso. Las diez tandas empiezan en la misma partida.

## La versión de GPU

`ejemplos/particulas/gpu/particulas.cu` da a cada partícula un hilo de CUDA. Cada paso tiene cinco fases: calcular la celda, ordenar por celda, reunir los datos en ese orden, buscar dónde empieza cada celda y, en la última, sumar fuerzas y mover. El orden de las vecinas es el de la CPU porque el radix sort de CUB es estable, igual que el reparto.

Compilada con `--fmad=false` escribe los mismos bits que P1. Hacen falta dos cosas. La primera es que no se junten el producto y la suma. La segunda, que se conserven los números denormales, los que están pegados al cero, y eso lo hace `nvcc` si no se le pide `-ftz=true` ni `-use_fast_math`. Con las dos basta, porque los kernels solo suman, restan, multiplican y comparan, y la norma IEEE 754 fija el resultado de esas operaciones hasta el último bit.

La segunda no la vigila la huella de la tabla. En las partidas normales no aparece ningún denormal, así que con `-ftz=true` sigue saliendo la misma. Quien revisó esta versión preparó noventa partidas extremas, contra la pared, fuera de la caja, muy rápidas o pegadas al cero, y con esa opción cambiaban treinta y cinco.

Sin `--fmad=false`, la multiplicación y la suma se juntan en una instrucción que redondea una vez. Con 16 384 partículas y la semilla 2026, en el primer paso ya cambian 11 918, y en el paso 100 han cambiado todas. La huella de 4096 partículas sale `0d29c14e…`, la misma que da GCC con `-ffp-contract=fast -march=znver4`. Lo que va detrás de `-Xcompiler` es para la parte que corre en el procesador, que solo prepara la partida, y no cambia ningún bit.

`comun.hpp` es una copia de la de CPU, y una prueba comprueba que siguen siendo iguales.

## Partículas con clase

`#dominio/particulas/clases.ts` y `ejemplos/particulas/con-clase/particulas.cpp` dan a cada partícula una clase. Todas suman las fuerzas igual y se mueven con cuatro números propios, que son fracciones exactas en `float`:

| Clase | Gravedad | Arrastre | Restitución | Escala de la fuerza |
|---|---|---|---|---|
| chispa | 1 | 1 | 1 | 1 |
| humo | −1/2 | 127/128 | 1/2 | 1 |
| metralla | 4 | 1 | 3/4 | 1/4 |
| brasa | 1/4 | 255/256 | 7/8 | 1/2 |

La fuerza se multiplica por su escala antes de restar la gravedad, la velocidad se multiplica por el arrastre antes de mover, y por la restitución después de rebotar. La clase de la partícula `id` es la que ocupa el lugar `id % clases` en la tabla.

La chispa es la partícula del modelo: una caja con solo chispas tiene la huella de la tabla de arriba. Con las cuatro clases, 200 partículas, 20 pasos y la semilla 2026 sale `11c3705cf3944a82e2ed6b17f4da39f1427ea65cacc542c1190f536778e27b91` en los dos lenguajes.

`avanzarConClases` mira la clase de cada partícula al llegar a ella. `avanzarPorClases` mueve primero todas las chispas, después todo el humo y así hasta acabar, y deja cada partícula en el sitio que tenía. Las dos dan los mismos bits.

## La caja que se ve

`CajaDeParticulas.astro` es una lámina a doble página. A la izquierda está la caja, grabada con rayas que engordan donde hay más partículas. A la derecha, su memoria, con un renglón por línea de caché. Al coger una partícula, un hilo la une con sus bytes.

```astro
<CajaDeParticulas titulo="Sesenta y cuatro partículas, y los bytes de una" pasos={1} seguida={37} />
```

Solo `titulo` es obligatorio. Lo demás dice con qué se la encuentra quien llega:

| Propiedad | Qué hace | Si no se pone |
|---|---|---|
| `titulo` | Qué se ve, en una frase | |
| `version` | De `P0` a `P10`; la de punteros es `P1p` | `P1` |
| `cuantas` | Cuántas partículas | 64 |
| `semilla` | La semilla de la partida | 2026 |
| `pasos` | Los que ya se han dado al llegar | 0 |
| `seguida` | El identificador de la que se sigue al abrir | ninguna |
| `capas` | Las hojas que lleva encima: `vecinas` enseña quién la empuja y `orden` une las partículas por su orden en la memoria | `['vecinas']` |
| `memoria` | Con `false`, la caja sola, para los capítulos que todavía no han hablado de la memoria | `true` |
| `bits` | Con `false`, sin las tiras de bits | lo mismo que `memoria` |
| `versiones` | Las que tienen lengüeta. Con una sola no hay lengüetas | todas |
| `cantidades` | Las que se pueden elegir. Con una lista vacía no se elige | de 1 a 10 000 |

Los colores salen del `data-volumen` en el que esté. En una columna de menos de 46 rem, la memoria va debajo de la caja, sin hilo, y se ve la tira de bits de un número cada vez.

### Qué es cierto y qué no se simula

Los bits que se ven los calcula `bufer.ts`, y la huella de debajo es la que escribe cualquiera de los programas con las mismas partículas, los mismos pasos y la misma semilla. Las direcciones, las líneas que se leen y los carriles que trabajan salen de `memoria.ts` y `vecindario.ts`.

La caja va igual de deprisa en todas las versiones, porque todas dan los mismos bits y el libro las mueve con el mismo motor. Lo que tarda cada una en una máquina de verdad está en las medidas de su capítulo. P0 es la excepción: suma en otro orden, así que tiene su propio paso, y no admite más de 1024 partículas.

Las direcciones se cuentan desde el principio de la línea de caché en la que empieza el primer array. De P0 a P2 los arrays son `std::vector` a secas, y `malloc` solo promete múltiplos de 16. Con glibc, uno de más de 128 KiB suele empezar en el byte 16 de su línea, y la caja se abre así. El lector puede moverlo a 0, 32 o 48 y ver cómo se parten las partículas. Desde P3 los programas piden que cada array empiece en una línea.

En P1′ se supone que `malloc` ha puesto las partículas una detrás de otra, a 80 bytes: 64 de cada una, 8 en los que apunta el tamaño y 8 que se van en redondear a un múltiplo de 16. Es lo que hace glibc en un programa recién empezado que ha reservado antes el array de punteros. En uno que lleva un rato pueden estar en cualquier sitio.

La memoria que se dibuja es la de las partículas. No están la segunda copia, a la que se ordenan, ni los arrays de las fuerzas, salvo en los bloques de P7, que las llevan dentro.

### Los casos

Cada uno tiene su prueba en `pruebas/navegador/particulas.navegador.ts` o junto al módulo que lo resuelve.

| Lo que hace el lector | Lo que pasa |
|---|---|
| Pulsa la manivela | La caja anda, a 128 pasos por segundo si la máquina llega. Otra pulsación la para |
| Gira la manivela con la mano | Un paso cada 2,8 grados, hacia delante o hacia atrás |
| La deja andando | En el paso 8192 vuelve al principio, mucho antes de que se caliente |
| Vuelve muy atrás | Llega hasta la copia más antigua de las 48 que se guardan, o al principio |
| Pulsa una partícula, un byte de la memoria o una de las que empujan | La sigue |
| Pulsa donde no hay ninguna | Deja de seguir |
| Arrastra una y la suelta | Sale con la velocidad de la mano, hasta un máximo. Una copia de la caja sigue sin tocar, y se tiñen las que ya no son iguales |
| La para antes de soltarla | Se queda quieta |
| Vuelve atrás, elige otra o borra lo que ha tocado con una en la mano | La suelta donde está |
| Arrastra con el dedo | Solo se lleva la que ya se seguía. Desde cualquier otra se pasa la página |
| Cambia un bit | Cambia ese número. Si la partícula se saliera de la caja, la cruzara en un paso o el número dejara de serlo, se queda como estaba y se dice por qué |
| Cambia un bit y lo devuelve | Se dice que todas son iguales otra vez |
| Vuelve al paso en que la tocó | La encuentra sin tocar |
| Pone dos en el mismo punto | No se empujan: no se cuentan entre las que empujan, y se explica |
| La deja sin nadie a menos de 1 | Se dice a cuánto está la más cercana de las que mira |
| Está a punto de dar contra una pared | Se dice que la velocidad va a cambiar por eso |
| Deja una sola partícula | Solo queda la gravedad |
| Pide 10 000 | Anda, más despacio si hace falta. El grabado pasa de rayas a puntos |
| Mueve el principio del array | Cambian las direcciones, y se dice si la partícula cabe en una línea o está partida entre dos. Desde P3 solo vale el 0 |
| Pasa a P0 con más de 1024 | Empieza otra vez con 1024 |
| Prefiere que nada se mueva | La manivela da la vuelta entera de una vez, y en el último paso vuelve al principio |
| No tiene JavaScript | Ve la estampa del paso que haya pedido el capítulo, con sus bytes y sus textos |
| Imprime | Sale la estampa del paso en el que está |

Con el teclado: las flechas llevan a la partícula más cercana hacia ese lado, con mayúsculas la mueven un octavo de celda, el espacio pone en marcha y para, el punto y la coma dan un paso adelante y atrás, Inicio va al principio y Escape deja de seguir. Esas teclas no llegan al libro, que pasa la página con las mismas flechas. Las demás, sí.

Con la caja en marcha, los textos y los bits cambian dos veces y media por segundo. Más deprisa no daría tiempo a leerlos, y una tira que parpadea muchas veces por segundo puede hacer daño a quien tiene epilepsia fotosensible.

Debajo de cada texto que cambia va, oculto, el más largo que puede salir en ese sitio (`LO_MAS_LARGO`, en `textos.ts`). Así, al dar un paso, al tocar una partícula o al rechazar un bit no se mueve nada de la página. Si cambias una frase, su prueba avisa si ya no cabe.

### Cómo está hecha

| Módulo de `src/ui/particulas/` | De qué se ocupa |
|---|---|
| `sesion.ts` | Lo que hace el lector, sin nada de pantalla: avanzar, volver, coger, soltar, cambiar un bit |
| `geometria.ts` y `grabado.ts` | Dónde va cada cosa y cuánto engorda cada raya. No saben de colores |
| `lienzo.ts`, `tinta.ts` y la hoja de estilos | El aspecto. Para cambiarlo no hay que tocar nada más |
| `svg.ts` | La estampa que va en el HTML, con las mismas formas |
| `textos.ts` | Lo que se cuenta con palabras |
| `elemento.ts` | El ratón, el dedo, el teclado y cuándo se pinta |

La caja no depende del motor de montajes. Si más adelante se quiere levantar del papel, `sesion.ts` y `geometria.ts` dan lo que necesita un `montaje`.
