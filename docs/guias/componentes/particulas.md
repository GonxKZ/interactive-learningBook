# La simulación de partículas

Una caja con partículas aparece en el primer capítulo, en papel, y llega a la GPU en el último volumen. Siempre es la misma. Cuando un capítulo cambia la disposición en memoria, reparte el trabajo entre ocho hilos o usa dieciséis carriles, el resultado tiene que seguir siendo el mismo bit a bit, y eso se demuestra comparando dos huellas.

Aquí están las reglas. Cualquier programa que las siga escribe los mismos bytes.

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

El compilador también puede cambiarlos. En C y C++ hay que compilar con `-ffp-contract=off`, y en CUDA con `--fmad=false`; si no, junta `a * b + c` en una instrucción que redondea una sola vez, y lo hace en unas versiones y en otras no. `-ffast-math` está prohibido.

### Hasta dónde aguanta

Los empujones añaden un poco de energía en cada paso, y la caja se calienta. Con 16 partículas y cinco semillas, la energía cinética media en el paso 10.000 es entre 1,4 y 2,4 veces la del paso 1.000. En el 100.000 es más de veinte veces mayor. Entre el paso 600.031 y el 1.024.260, según la semilla, alguna partícula ya recorre más de un lado de la caja en un solo paso, un rebote no basta y se sale.

Las huellas siguen coincidiendo, porque todas las versiones cuentan a la que se ha salido en la celda de la pared. Lo que ya no se parece a nada es el dibujo. Una animación que no se para tiene que volver a empezar mucho antes: a 60 pasos por segundo, 100.000 son 28 minutos.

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
