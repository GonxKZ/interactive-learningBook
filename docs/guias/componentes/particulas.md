# La simulación de partículas «P»

Este documento fija el modelo cerrado de la simulación de partículas que atraviesa el libro, desde la versión en C hasta la GPU en CUDA. Cualquier implementación de la simulación base (en TypeScript, C, C++ o CUDA) debe escribir exactamente los mismos bytes en el volcado canónico para la misma semilla, el mismo número de partículas y los mismos pasos.

## Constantes y geometría de la caja

Toda la aritmética usa IEEE 754 `float` (binario32). En C y C++ se compila siempre con `-ffp-contract=off`, y en CUDA con `--fmad=false`. Prohibido `-ffast-math`. Sin esa opción, el compilador contrae `a * b + c` en una sola instrucción FMA en unas versiones y no en otras, y los bits dejan de coincidir.

| Constante | Valor exacto en `float` | Motivo |
|---|---|---|
| `DENSIDAD` | `4.0f` | Mantiene constantes las vecinas por partícula al crecer `N`. Dividir entre `4` es exacto. |
| `RIGIDEZ` | `64.0f` | Fuerza de repulsión polinómica; potencia de dos. |
| `GRAVEDAD` | `1.0f` | Aceleración constante hacia abajo (`-y`). |
| `DT` | `1.0f / 128.0f` (`2⁻⁷`) | Paso fijo de Euler semiimplícito; multiplicar por él es exacto salvo subnormales. |
| `RADIO_DE_CORTE` | `1.0f` | Dos partículas se empujan si `r² < 1.0f`. |
| `MAXIMO` | `16.777.216` (`2²⁴`) | Hasta aquí `(float)cuantas` no redondea ningún entero. |

El lado de la caja cuadrada `[0, L] × [0, L]` es `L = sqrtf((float)cuantas / 4.0f)`. La rejilla uniforme tiene `celdas_por_lado = max(1, (int)L)` celdas por eje. Las primeras `celdas_por_lado - 1` celdas miden exactamente `1.0` de lado y la última llega hasta `L` (mide entre `1.0` y `2.0`, o `L` si solo hay una celda). Así la celda de `(x, y)` se obtiene truncando `x` e `y` y acotando a `[0, celdas_por_lado - 1]`, sin divisiones en coma flotante, y toda pareja con `r² < 1.0f` vive dentro del bloque de `3 × 3` celdas vecinas.

## Generador y estado inicial

El generador es `mulberry32` (32 bits de estado), compartido con `#dominio/azar/azar.ts`:

```c
static uint32_t mulberry32(uint32_t *estado) {
    uint32_t z = (*estado += 0x6D2B79F5u);
    z = (z ^ (z >> 15)) * (z | 1u);
    z ^= z + (z ^ (z >> 7)) * (z | 61u);
    return z ^ (z >> 14);
}
static float uniforme(uint32_t *estado) {
    return (float)(mulberry32(estado) >> 8) / 16777216.0f;
}
```

El estado inicial empieza con `estado = semilla` y rellena cada partícula `i = 0 .. cuantas - 1` con cuatro tiradas en este orden:

1. `id = i`
2. `x = uniforme() * lado`
3. `y = uniforme() * lado`
4. `vx = uniforme() - 0.5f`
5. `vy = uniforme() - 0.5f`

## Orden de las operaciones en cada paso

Cada paso de P1 a P9 y de la versión CUDA hace tres fases en este orden:

1. **Ordenación por recuento estable**: calcula `celda[i]` para cada partícula, construye el histograma, calcula la suma de prefijos exclusiva `inicio[0..total_celdas]` y reparte las partículas al búfer destino conservando el orden relativo dentro de cada celda.
2. **Fuerzas en orden fijo**: para cada celda `c` y cada partícula `i` en `[inicio[c], inicio[c + 1])`, parte de `fx = 0.0f`, `fy = 0.0f` y recorre las 9 celdas vecinas en orden fijo (`dy = -1, 0, 1` por fuera y `dx = -1, 0, 1` por dentro). Para cada vecina `j != i` en `[inicio[v], inicio[v + 1])`:
   - `dx = x[i] - x[j]`, `dy = y[i] - y[j]`
   - `r2 = dx * dx + dy * dy`
   - si `r2 < 1.0f`: `w = 1.0f - r2`, `f = (RIGIDEZ * w) * w`, `fx = fx + f * dx`, `fy = fy + f * dy`.
   En las versiones sin saltos o SIMD se selecciona el acumulador anterior en los carriles inactivos (nunca se suma `0.0f` multiplicado por una máscara).
3. **Integración de Euler semiimplícito y paredes reflectantes**:
   - `vx = vx + fx * DT`
   - `vy = vy + (fy - GRAVEDAD) * DT`
   - `x = x + vx * DT`, `y = y + vy * DT`
   - Para cada eje: si `pos < 0.0f`, `pos = -pos` y `vel = -vel`; después, si `pos > lado`, `pos = (lado + lado) - pos` y `vel = -vel`.

En TypeScript cada operación suma, resta, producto y raíz cuadrada va envuelta en `Math.fround`. Como binario64 tiene 53 bits de mantisa y binario32 tiene 24 (`53 >= 2 * 24 + 2`), no se produce doble redondeo y los resultados coinciden bit a bit con C, C++ y CUDA.

## Volcado canónico y huellas comprobadas

Tras `pasos` pasos, las partículas se ordenan por `id` creciente y se escribe una línea ASCII por partícula con `id` en decimal y los 32 bits exactos de `x`, `y`, `vx` y `vy` en ocho cifras hexadecimales minúsculas:

```text
0 3e86bf03 3b972996 bed53263 3f21f796
1 3eef62da 3f0c1a97 3cea1d20 3e924102
```

La huella es el SHA-256 de esos bytes (`sha256sum` en terminal o `huellaCanonico` en `#dominio/particulas/modelo.ts`). Huellas comprobadas entre TypeScript, `ejemplos/particulas/modelo/particulas.c` (GCC 15.2 y Clang 21), P1 a P9 y CUDA (`--fmad=false`):

| Partículas | Pasos | Semilla | SHA-256 canónico |
|---|---|---|---|
| 1 | 10 | 2026 | `07b1d332a2fe27377236426693c78d7a4d7824f56278ec6002997c9946f9ee7b` |
| 4 | 0 | 2026 | `ab750ddf285c0af45effc95076d90c136ee07fdaf7691495beb1703c6426b212` |
| 16 | 10 | 2026 | `4eed0e45b75b853451e4ed74e1ac148f271e8956f7eb5c8f60d19f0dbb39342b` |
| 64 | 20 | 2026 | `b424599bc0337bca478f57242a747f36d6052875a6c3c4214c98d3fd9c91bba0` |
| 4.096 | 20 | 2026 | `a9d59a574a9a423d1d833b176b655082fb0d500d2165f8b870107b0b68a71342` |
| 4.096 | 100 | 2026 | `a9045e7c602e54024c5229d7d4fa7b1d3642f290700b121ddb4d8e64fb687472` |
| 16.384 | 100 | 2026 | `ed00f6d6784bc9cbbf54e72f40bb3d7ae24eb12314929dcc6546d0d12d79b6dd` |

Si se activa la contracción FMA (`-ffp-contract=fast` en GCC o `--fmad=true` en `nvcc`), la huella de `4.096` partículas tras `100` pasos cambia a `0d29c14e7972b9c9af7b86d17eff9bd7db98867c14b20656459931404c71fb70`.

## Versiones en `ejemplos/particulas/`

Cada versión es un programa corto y autónomo con su `manifiesto.json`:

| Carpeta | Versión | Qué cambia respecto de la anterior | Equivalencia con P1 |
|---|---|---|---|
| `modelo/` | Referencia | C23 mínimo con el modelo cerrado y cabecera `clases_lab10.hpp` | Referencia |
| `p0-ingenua/` | P0 | AoS de 64 B (con campos fríos) y doble bucle `O(N²)` | Tolerancia (`γ_n · Σ|f_ij|`) |
| `p1-rejilla/` | P1 | Rejilla uniforme, histograma, prefijos y reparto estable | Base |
| `p1p-punteros/` | P1′ | Un `std::unique_ptr<Particula>` disperso por partícula | Bit a bit |
| `p2-caliente-frio/` | P2 | Separa 20 B calientes de 44 B fríos | Bit a bit |
| `p3-soa/` | P3 | Arrays separados alineados a 64 B por campo | Bit a bit |
| `p4-sin-saltos/` | P4 | Selección del acumulador sin ramas en corte y paredes | Bit a bit |
| `p5-autovectorizada/` | P5 | Bucle interior sobre `i`, `__restrict__`, `-O3 -march=znver4` | Bit a bit |
| `p6-simd/` | P6 | Intrínsecos AVX-512 de 16 carriles y variante `std::experimental::simd` | Bit a bit |
| `p7-aosoa/` | P7 | Bloques `Bloque16` alineados a 64 B | Bit a bit |
| `p8-paralela/` | P8 | `std::thread` y `std::barrier` con histogramas privados por hilo | Bit a bit |
| `p9-paralela-simd/` | P9 | Rejilla paralela de P8 con el núcleo AVX-512 de P6 | Bit a bit |
| `p10-tercera-ley/` | P10 | Medio bloque de 5 celdas; calcula cada par una sola vez | Tolerancia en paralelo; exacta en barrido secuencial por filas |
| `gpu-cuda/` | GPU | 5 kernels CUDA + `cub::DeviceRadixSort` estable (`--fmad=false`) | Bit a bit |

## Extensión opcional de clases para el laboratorio 10

El módulo `#dominio/particulas/clases.ts` y la cabecera `ejemplos/particulas/modelo/clases_lab10.hpp` añaden encima del modelo base tres clases con física distinta (`chispa`, `humo` y `metralla`), una cuarta clase extensible (`brasa`, o cualquier `ReglaDeClase` propia) y un campo frío (`DatosFrios`) que el paso físico nunca lee.

- Cuando todas las partículas son `chispa` con fuerzas activas, las operaciones son idénticas a las del modelo base y producen el mismo SHA-256.
- Aumentar `bytesFriosExtra` cambia la memoria recorrida en AoS sin modificar un solo bit de `x`, `y`, `vx`, `vy`.
- Despachar partícula a partícula (`avanzarConClases`) y agrupar por clase (`avanzarConClasesPorClase`, como en SoA y ECS) producen la misma huella SHA-256.

## Componente interactivo `<CajaDeParticulas />`

El componente vive en `src/ui/particulas/CajaDeParticulas.astro` (envoltura estática que hidrata `CajaDeParticulas.tsx` al hacerse visible). Sin JavaScript o al imprimir dibuja el fotograma estático en SVG, la huella SHA-256 y los bytes IEEE 754 de la partícula elegida.

```astro
---
import CajaDeParticulas from '#ui/particulas/CajaDeParticulas.astro';
---

<CajaDeParticulas
  titulo="Dieciséis partículas con carriles AVX-512"
  version="P6"
  cuantas={16}
  semilla={2026}
  senalar="simd"
  escala="normal"
/>
```

Propiedades disponibles:

| Propiedad | Valores | Por omisión |
|---|---|---|
| `version` | `'P0'` a `'P10'` (incluida `'P1p'`) | `'P1'` |
| `cuantas` | entero entre `1` y `10000` | `32` |
| `semilla` | entero sin signo de 32 bits | `2026` |
| `senalar` | `'nada' \| 'rejilla' \| 'vecinas' \| 'simd' \| 'bytes'` | `'rejilla'` |
| `escala` | `'compacta' \| 'normal' \| 'amplia'` | `'normal'` |
| `seleccionada` | identificador de partícula o `null` | `0` |
| `titulo` | texto de cabecera y etiqueta accesible | `'Caja de partículas «P»'` |

Con el foco en la caja, las flechas izquierda y derecha cambian la partícula seguida, `Enter` o `.` avanza un paso y `Espacio` reproduce o pausa. Cuando el sistema pide movimiento reducido, la reproducción continua queda bloqueada y el avance paso a paso sigue disponible.
