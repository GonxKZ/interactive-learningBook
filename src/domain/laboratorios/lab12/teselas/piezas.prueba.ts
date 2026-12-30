/** Las piezas de la mesa en unos cuantos momentos, con todo lo que se puede leer en ellas. */
import { describe, expect, it } from 'vitest';
import {
  HASTA_EL_FINAL,
  atender,
  avanzar,
  cambiar,
  ficha,
  hacer,
  motor,
  multiplicar,
  piezas,
} from './_pruebas/historia.ts';

describe('las piezas', () => {
  it('antes de empezar', () => {
    expect(piezas(multiplicar()).map(ficha)).toEqual([
      'programa | suelta | El programa | Producto sin trocear, en el orden `i`, `j` y `k` | Cuentas hechas: 0 de 216 | necesita mesa: Solo puede hacer cuentas con lo que hay en ella.',
      'bucle-0 | programa | El bucle `i` | `i = 0` | Vueltas: 6 | controla bucle-1: Por cada vuelta suya, el de dentro las da todas.',
      'bucle-1 | programa | El bucle `j` | `j = 0` | Vueltas: 6 | controla bucle-2: Por cada vuelta suya, el de dentro las da todas.',
      'bucle-2 | programa | El bucle `k` | `k = 0` | Vueltas: 6 | ',
      'mando-orden | programa | El orden de los bucles | `i`, `j` y `k` |  | ',
      'mando-tesela | programa | El lado de la tesela | Sin trocear |  | ',
      'mando-grande | programa | El lado de la tesela grande | No hay |  | ',
      'mesa | suelta | La mesa | 0 de 25 sitios ocupados | Han cambiado y hay que devolverlos: 0; Han llegado: 0; Han vuelto: 0 | ',
      'mando-sitio | mesa | Cuánto cabe en la mesa | 25 números |  | ',
      'mando-sitio-grande | mesa | Cuánto cabe en la mesa grande | No hay |  | ',
      'matriz-a | suelta | La matriz A | 6 × 6, 36 números | Han salido del estante: 0; Han vuelto: 0; Veces que ha salido cada número: 0,0 | ',
      'matriz-a/0-0 | matriz-a | A, filas 0 a 3 y columnas 0 a 3 | 0 de 16 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-a/0-1 | matriz-a | A, filas 0 a 3 y columnas 4 a 5 | 0 de 8 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-a/1-0 | matriz-a | A, filas 4 a 5 y columnas 0 a 3 | 0 de 8 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-a/1-1 | matriz-a | A, filas 4 a 5 y columnas 4 a 5 | 0 de 4 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-b | suelta | La matriz B | 6 × 6, 36 números | Han salido del estante: 0; Han vuelto: 0; Veces que ha salido cada número: 0,0 | ',
      'matriz-b/0-0 | matriz-b | B, filas 0 a 3 y columnas 0 a 3 | 0 de 16 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-b/0-1 | matriz-b | B, filas 0 a 3 y columnas 4 a 5 | 0 de 8 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-b/1-0 | matriz-b | B, filas 4 a 5 y columnas 0 a 3 | 0 de 8 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-b/1-1 | matriz-b | B, filas 4 a 5 y columnas 4 a 5 | 0 de 4 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-c | suelta | La matriz C | 6 × 6, 36 números | Han salido del estante: 0; Han vuelto: 0; Veces que ha salido cada número: 0,0 | espera bucle-2: Es la que se queda quieta mientras gira el último de los bucles de fuera.',
      'matriz-c/0-0 | matriz-c | C, filas 0 a 3 y columnas 0 a 3 | 0 de 16 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-c/0-1 | matriz-c | C, filas 0 a 3 y columnas 4 a 5 | 0 de 8 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-c/1-0 | matriz-c | C, filas 4 a 5 y columnas 0 a 3 | 0 de 8 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-c/1-1 | matriz-c | C, filas 4 a 5 y columnas 4 a 5 | 0 de 4 en la mesa | Han cambiado en la mesa: 0 | ',
      'cota | suelta | El mínimo de viajes | Al menos 108 números traídos | Cuentas del programa: 216 | controla grafico: Ningún punto puede quedar por debajo.',
      'grafico | suelta | Los programas que han acabado | 0 programas |  | ',
    ]);
  });

  it('a medias, sin trocear', () => {
    expect(
      piezas(hacer(multiplicar(), avanzar(1), avanzar(1), avanzar(1), avanzar(1), avanzar(1)).estado).map(
        ficha,
      ),
    ).toEqual([
      'programa | suelta | El programa | Producto sin trocear, en el orden `i`, `j` y `k` | Cuentas hechas: 30 de 216 | necesita mesa: Solo puede hacer cuentas con lo que hay en ella.',
      'bucle-0 | programa | El bucle `i` | `i = 0` | Vueltas: 6 | controla bucle-1: Por cada vuelta suya, el de dentro las da todas.',
      'bucle-1 | programa | El bucle `j` | `j = 5` | Vueltas: 6 | controla bucle-2: Por cada vuelta suya, el de dentro las da todas.',
      'bucle-2 | programa | El bucle `k` | `k = 0` | Vueltas: 6 | ',
      'mando-orden | programa | El orden de los bucles | `i`, `j` y `k` |  | ',
      'mando-tesela | programa | El lado de la tesela | Sin trocear |  | ',
      'mando-grande | programa | El lado de la tesela grande | No hay |  | ',
      'mesa | suelta | La mesa | 25 de 25 sitios ocupados | De A: 6; De B: 16; De C: 3; Han cambiado y hay que devolverlos: 3; Han llegado: 41; Han vuelto: 2 | ',
      'mando-sitio | mesa | Cuánto cabe en la mesa | 25 números |  | ',
      'mando-sitio-grande | mesa | Cuánto cabe en la mesa grande | No hay |  | ',
      'matriz-a | suelta | La matriz A | 6 × 6, 36 números | Han salido del estante: 6; Han vuelto: 0; Veces que ha salido cada número: 0,2 | ',
      'matriz-a/0-0 | matriz-a | A, filas 0 a 3 y columnas 0 a 3 | 4 de 16 en la mesa | Han cambiado en la mesa: 0 | alimenta mesa: Algunos de sus números están allí.',
      'matriz-a/0-1 | matriz-a | A, filas 0 a 3 y columnas 4 a 5 | 2 de 8 en la mesa | Han cambiado en la mesa: 0 | alimenta mesa: Algunos de sus números están allí.',
      'matriz-a/1-0 | matriz-a | A, filas 4 a 5 y columnas 0 a 3 | 0 de 8 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-a/1-1 | matriz-a | A, filas 4 a 5 y columnas 4 a 5 | 0 de 4 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-b | suelta | La matriz B | 6 × 6, 36 números | Han salido del estante: 30; Han vuelto: 0; Veces que ha salido cada número: 0,8 | ',
      'matriz-b/0-0 | matriz-b | B, filas 0 a 3 y columnas 0 a 3 | 6 de 16 en la mesa | Han cambiado en la mesa: 0 | alimenta mesa: Algunos de sus números están allí.',
      'matriz-b/0-1 | matriz-b | B, filas 0 a 3 y columnas 4 a 5 | 4 de 8 en la mesa | Han cambiado en la mesa: 0 | alimenta mesa: Algunos de sus números están allí.',
      'matriz-b/1-0 | matriz-b | B, filas 4 a 5 y columnas 0 a 3 | 4 de 8 en la mesa | Han cambiado en la mesa: 0 | alimenta mesa: Algunos de sus números están allí.',
      'matriz-b/1-1 | matriz-b | B, filas 4 a 5 y columnas 4 a 5 | 2 de 4 en la mesa | Han cambiado en la mesa: 0 | alimenta mesa: Algunos de sus números están allí.',
      'matriz-c | suelta | La matriz C | 6 × 6, 36 números | Han salido del estante: 5; Han vuelto: 2; Veces que ha salido cada número: 0,1 | espera bucle-2: Es la que se queda quieta mientras gira el último de los bucles de fuera.',
      'matriz-c/0-0 | matriz-c | C, filas 0 a 3 y columnas 0 a 3 | 2 de 16 en la mesa | Han cambiado en la mesa: 2 | alimenta mesa: Algunos de sus números están allí.',
      'matriz-c/0-1 | matriz-c | C, filas 0 a 3 y columnas 4 a 5 | 1 de 8 en la mesa | Han cambiado en la mesa: 1 | alimenta mesa: Algunos de sus números están allí.',
      'matriz-c/1-0 | matriz-c | C, filas 4 a 5 y columnas 0 a 3 | 0 de 8 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-c/1-1 | matriz-c | C, filas 4 a 5 y columnas 4 a 5 | 0 de 4 en la mesa | Han cambiado en la mesa: 0 | ',
      'cota | suelta | El mínimo de viajes | Al menos 108 números traídos | Cuentas del programa: 216 | controla grafico: Ningún punto puede quedar por debajo.',
      'grafico | suelta | Los programas que han acabado | 0 programas |  | ',
    ]);
  });

  it('con dos tamaños de tesela y dos mesas, acabado', () => {
    expect(
      piezas(
        hacer(multiplicar({ orden: 'ikj', tesela: 1, grande: 3 }, { sitios: [25, 300] }), HASTA_EL_FINAL)
          .estado,
      ).map(ficha),
    ).toEqual([
      'programa | suelta | El programa | Producto sin trocear, dentro de otras de 3 × 3, en el orden `i`, `k` y `j` | Cuentas hechas: 216 de 216 | necesita mesa: Solo puede hacer cuentas con lo que hay en ella.',
      'bucle-0 | programa | El bucle `ig` | `ig = 0` | Vueltas: 2 | controla bucle-1: Por cada vuelta suya, el de dentro las da todas.',
      'bucle-1 | programa | El bucle `kg` | `kg = 0` | Vueltas: 2 | controla bucle-2: Por cada vuelta suya, el de dentro las da todas.',
      'bucle-2 | programa | El bucle `jg` | `jg = 0` | Vueltas: 2 | controla bucle-3: Por cada vuelta suya, el de dentro las da todas.',
      'bucle-3 | programa | El bucle `i` | `i = 0` | Vueltas: 3 | controla bucle-4: Por cada vuelta suya, el de dentro las da todas.',
      'bucle-4 | programa | El bucle `k` | `k = 0` | Vueltas: 3 | controla bucle-5: Por cada vuelta suya, el de dentro las da todas.',
      'bucle-5 | programa | El bucle `j` | `j = 0` | Vueltas: 3 | ',
      'mando-orden | programa | El orden de los bucles | `i`, `k` y `j` |  | ',
      'mando-tesela | programa | El lado de la tesela | Sin trocear |  | ',
      'mando-grande | programa | El lado de la tesela grande | 3 |  | ',
      'mesa | suelta | La mesa | 25 de 25 sitios ocupados | De A: 7; De B: 9; De C: 9; Han cambiado y hay que devolverlos: 0; Han llegado: 216; Han vuelto: 72 | necesita mesa-grande: Lo que le falta lo busca primero allí.',
      'mando-sitio | mesa | Cuánto cabe en la mesa | 25 números |  | ',
      'mando-sitio-grande | mesa | Cuánto cabe en la mesa grande | 300 números |  | ',
      'mesa-grande | suelta | La mesa grande | 108 de 300 sitios ocupados | De A: 36; De B: 36; De C: 36; Han cambiado y hay que devolverlos: 0; Han llegado: 108; Han vuelto: 36 | ',
      'matriz-a | suelta | La matriz A | 6 × 6, 36 números | Han salido del estante: 36; Han vuelto: 0; Veces que ha salido cada número: 1,0 | espera bucle-2: Es la que se queda quieta mientras gira el último de los bucles de fuera.',
      'matriz-a/0-0 | matriz-a | A, filas 0 a 3 y columnas 0 a 3 | 0 de 16 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-a/0-1 | matriz-a | A, filas 0 a 3 y columnas 4 a 5 | 1 de 8 en la mesa | Han cambiado en la mesa: 0 | alimenta mesa: Algunos de sus números están allí.',
      'matriz-a/1-0 | matriz-a | A, filas 4 a 5 y columnas 0 a 3 | 2 de 8 en la mesa | Han cambiado en la mesa: 0 | alimenta mesa: Algunos de sus números están allí.',
      'matriz-a/1-1 | matriz-a | A, filas 4 a 5 y columnas 4 a 5 | 4 de 4 en la mesa | Han cambiado en la mesa: 0 | alimenta mesa: Algunos de sus números están allí.',
      'matriz-b | suelta | La matriz B | 6 × 6, 36 números | Han salido del estante: 36; Han vuelto: 0; Veces que ha salido cada número: 1,0 | ',
      'matriz-b/0-0 | matriz-b | B, filas 0 a 3 y columnas 0 a 3 | 1 de 16 en la mesa | Han cambiado en la mesa: 0 | alimenta mesa: Algunos de sus números están allí.',
      'matriz-b/0-1 | matriz-b | B, filas 0 a 3 y columnas 4 a 5 | 2 de 8 en la mesa | Han cambiado en la mesa: 0 | alimenta mesa: Algunos de sus números están allí.',
      'matriz-b/1-0 | matriz-b | B, filas 4 a 5 y columnas 0 a 3 | 2 de 8 en la mesa | Han cambiado en la mesa: 0 | alimenta mesa: Algunos de sus números están allí.',
      'matriz-b/1-1 | matriz-b | B, filas 4 a 5 y columnas 4 a 5 | 4 de 4 en la mesa | Han cambiado en la mesa: 0 | alimenta mesa: Algunos de sus números están allí.',
      'matriz-c | suelta | La matriz C | 6 × 6, 36 números | Han salido del estante: 36; Han vuelto: 36; Veces que ha salido cada número: 1,0 | ',
      'matriz-c/0-0 | matriz-c | C, filas 0 a 3 y columnas 0 a 3 | 1 de 16 en la mesa | Han cambiado en la mesa: 0 | alimenta mesa: Algunos de sus números están allí.',
      'matriz-c/0-1 | matriz-c | C, filas 0 a 3 y columnas 4 a 5 | 2 de 8 en la mesa | Han cambiado en la mesa: 0 | alimenta mesa: Algunos de sus números están allí.',
      'matriz-c/1-0 | matriz-c | C, filas 4 a 5 y columnas 0 a 3 | 2 de 8 en la mesa | Han cambiado en la mesa: 0 | alimenta mesa: Algunos de sus números están allí.',
      'matriz-c/1-1 | matriz-c | C, filas 4 a 5 y columnas 4 a 5 | 4 de 4 en la mesa | Han cambiado en la mesa: 0 | alimenta mesa: Algunos de sus números están allí.',
      'cota | suelta | El mínimo de viajes | Al menos 108 números traídos | Cuentas del programa: 216 | controla grafico: Ningún punto puede quedar por debajo.',
      'grafico | suelta | Los programas que han acabado | 1 programa |  | ',
      'vuelta-producto-6-ikj-1-3-25-300 | grafico | Producto sin trocear, dentro de otras de 3 × 3, en el orden `i`, `k` y `j` | 144 viajes | Cabían en la mesa: 25 y 300; Traídos: 108; Devueltos: 36; FLOP por byte: 0,75; Techo de la memoria con esos FLOP por byte: 75,0 GFLOP/s | ',
    ]);
  });

  it('la atención que guarda los parecidos, en la segunda pasada', () => {
    expect(piezas(hacer(atender(), avanzar(0), avanzar(1), avanzar(2)).estado).map(ficha)).toEqual([
      'programa | suelta | El programa | Atención que guarda los parecidos | Vueltas hechas: 157 de 432 | necesita mesa: Solo puede hacer cuentas con lo que hay en ella.',
      'bucle-0 | programa | Las tres pasadas | la softmax | Vueltas: 3 | controla bucle-1: Por cada vuelta suya, el de dentro las da todas.',
      'bucle-1 | programa | El bucle `i` | `i = 1` | Vueltas: 12 | controla bucle-2: Por cada vuelta suya, el de dentro las da todas.',
      'bucle-2 | programa | El bucle `j` | `j = 1` | Vueltas: 12 | ',
      'mando-manera | programa | Qué se hace con los parecidos | Se guardan todos |  | ',
      'mando-tesela | programa | El lado de la tesela | Sin trocear |  | ',
      'mando-posiciones | programa | Cuántas posiciones hay | 12 |  | ',
      'mesa | suelta | La mesa | 25 de 25 sitios ocupados | De Q: 2; De K: 3; De S: 15; De R: 5; Han cambiado y hay que devolverlos: 18; Han llegado: 327; Han vuelto: 153 | ',
      'mando-sitio | mesa | Cuánto cabe en la mesa | 25 números |  | ',
      'mando-sitio-grande | mesa | Cuánto cabe en la mesa grande | No hay |  | ',
      'matriz-q | suelta | Las consultas | 12 × 2, 24 números | Han salido del estante: 24; Han vuelto: 0; Veces que ha salido cada número: 1,0 | ',
      'matriz-q/0-0 | matriz-q | Q, filas 0 a 3 y columnas 0 a 1 | 0 de 8 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-q/1-0 | matriz-q | Q, filas 4 a 7 y columnas 0 a 1 | 0 de 8 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-q/2-0 | matriz-q | Q, filas 8 a 11 y columnas 0 a 1 | 2 de 8 en la mesa | Han cambiado en la mesa: 0 | alimenta mesa: Algunos de sus números están allí.',
      'matriz-k | suelta | Las claves | 12 × 2, 24 números | Han salido del estante: 288; Han vuelto: 0; Veces que ha salido cada número: 12,0 | ',
      'matriz-k/0-0 | matriz-k | K, filas 0 a 3 y columnas 0 a 1 | 0 de 8 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-k/1-0 | matriz-k | K, filas 4 a 7 y columnas 0 a 1 | 0 de 8 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-k/2-0 | matriz-k | K, filas 8 a 11 y columnas 0 a 1 | 3 de 8 en la mesa | Han cambiado en la mesa: 0 | alimenta mesa: Algunos de sus números están allí.',
      'matriz-v | suelta | Los valores | 12 × 2, 24 números | Han salido del estante: 0; Han vuelto: 0; Veces que ha salido cada número: 0,0 | ',
      'matriz-v/0-0 | matriz-v | V, filas 0 a 3 y columnas 0 a 1 | 0 de 8 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-v/1-0 | matriz-v | V, filas 4 a 7 y columnas 0 a 1 | 0 de 8 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-v/2-0 | matriz-v | V, filas 8 a 11 y columnas 0 a 1 | 0 de 8 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-s | suelta | La matriz de parecidos | 12 × 12, 144 números | Han salido del estante: 13; Han vuelto: 142; Veces que ha salido cada número: 0,1 | ',
      'matriz-s/0-0 | matriz-s | S, filas 0 a 3 y columnas 0 a 3 | 5 de 16 en la mesa | Han cambiado en la mesa: 5 | alimenta mesa: Algunos de sus números están allí.',
      'matriz-s/0-1 | matriz-s | S, filas 0 a 3 y columnas 4 a 7 | 4 de 16 en la mesa | Han cambiado en la mesa: 4 | alimenta mesa: Algunos de sus números están allí.',
      'matriz-s/0-2 | matriz-s | S, filas 0 a 3 y columnas 8 a 11 | 4 de 16 en la mesa | Han cambiado en la mesa: 4 | alimenta mesa: Algunos de sus números están allí.',
      'matriz-s/1-0 | matriz-s | S, filas 4 a 7 y columnas 0 a 3 | 0 de 16 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-s/1-1 | matriz-s | S, filas 4 a 7 y columnas 4 a 7 | 0 de 16 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-s/1-2 | matriz-s | S, filas 4 a 7 y columnas 8 a 11 | 0 de 16 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-s/2-0 | matriz-s | S, filas 8 a 11 y columnas 0 a 3 | 0 de 16 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-s/2-1 | matriz-s | S, filas 8 a 11 y columnas 4 a 7 | 0 de 16 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-s/2-2 | matriz-s | S, filas 8 a 11 y columnas 8 a 11 | 2 de 16 en la mesa | Han cambiado en la mesa: 2 | alimenta mesa: Algunos de sus números están allí.',
      'matriz-r | suelta | Lo que se sabe de cada consulta | 12 × 2, 24 números | Han salido del estante: 2; Han vuelto: 11; Veces que ha salido cada número: 0,1 | ',
      'matriz-r/0-0 | matriz-r | R, filas 0 a 3 y columnas 0 a 1 | 4 de 8 en la mesa | Han cambiado en la mesa: 2 | alimenta mesa: Algunos de sus números están allí.',
      'matriz-r/1-0 | matriz-r | R, filas 4 a 7 y columnas 0 a 1 | 0 de 8 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-r/2-0 | matriz-r | R, filas 8 a 11 y columnas 0 a 1 | 1 de 8 en la mesa | Han cambiado en la mesa: 1 | alimenta mesa: Algunos de sus números están allí.',
      'matriz-o | suelta | La salida | 12 × 2, 24 números | Han salido del estante: 0; Han vuelto: 0; Veces que ha salido cada número: 0,0 | ',
      'matriz-o/0-0 | matriz-o | O, filas 0 a 3 y columnas 0 a 1 | 0 de 8 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-o/1-0 | matriz-o | O, filas 4 a 7 y columnas 0 a 1 | 0 de 8 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-o/2-0 | matriz-o | O, filas 8 a 11 y columnas 0 a 1 | 0 de 8 en la mesa | Han cambiado en la mesa: 0 | ',
      'grafico | suelta | Los programas que han acabado | 0 programas |  | ',
    ]);
  });

  it('la atención por teselas, antes de empezar y con el mayor recién cambiado', () => {
    expect(
      piezas(
        hacer(atender({ manera: 'sin-guardar', tesela: 4 }), avanzar(3), avanzar(3), avanzar(3)).estado,
      ).map(ficha),
    ).toEqual([
      'programa | suelta | El programa | Atención que no guarda los parecidos, por teselas de 4 × 4 | Vueltas hechas: 3 de 144 | necesita mesa: Solo puede hacer cuentas con lo que hay en ella.',
      'bucle-0 | programa | El bucle `it` | `it = 0` | Vueltas: 3 | controla bucle-1: Por cada vuelta suya, el de dentro las da todas.',
      'bucle-1 | programa | El bucle `jt` | `jt = 0` | Vueltas: 3 | controla bucle-2: Por cada vuelta suya, el de dentro las da todas.',
      'bucle-2 | programa | El bucle `i` | `i = 0` | Vueltas: 4 | controla bucle-3: Por cada vuelta suya, el de dentro las da todas.',
      'bucle-3 | programa | El bucle `j` | `j = 3` | Vueltas: 4 | ',
      'mando-manera | programa | Qué se hace con los parecidos | No se guardan |  | ',
      'mando-tesela | programa | El lado de la tesela | 4 |  | ',
      'mando-posiciones | programa | Cuántas posiciones hay | 12 |  | ',
      'mesa | suelta | La mesa | 18 de 25 sitios ocupados | De Q: 2; De K: 6; De V: 6; De R: 2; De O: 2; Han cambiado y hay que devolverlos: 4; Han llegado: 14; Han vuelto: 0 | ',
      'mando-sitio | mesa | Cuánto cabe en la mesa | 25 números |  | ',
      'mando-sitio-grande | mesa | Cuánto cabe en la mesa grande | No hay |  | ',
      'matriz-q | suelta | Las consultas | 12 × 2, 24 números | Han salido del estante: 2; Han vuelto: 0; Veces que ha salido cada número: 0,1 | ',
      'matriz-q/0-0 | matriz-q | Q, filas 0 a 3 y columnas 0 a 1 | 2 de 8 en la mesa | Han cambiado en la mesa: 0 | alimenta mesa: Algunos de sus números están allí.',
      'matriz-q/1-0 | matriz-q | Q, filas 4 a 7 y columnas 0 a 1 | 0 de 8 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-q/2-0 | matriz-q | Q, filas 8 a 11 y columnas 0 a 1 | 0 de 8 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-k | suelta | Las claves | 12 × 2, 24 números | Han salido del estante: 6; Han vuelto: 0; Veces que ha salido cada número: 0,3 | ',
      'matriz-k/0-0 | matriz-k | K, filas 0 a 3 y columnas 0 a 1 | 6 de 8 en la mesa | Han cambiado en la mesa: 0 | alimenta mesa: Algunos de sus números están allí.',
      'matriz-k/1-0 | matriz-k | K, filas 4 a 7 y columnas 0 a 1 | 0 de 8 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-k/2-0 | matriz-k | K, filas 8 a 11 y columnas 0 a 1 | 0 de 8 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-v | suelta | Los valores | 12 × 2, 24 números | Han salido del estante: 6; Han vuelto: 0; Veces que ha salido cada número: 0,3 | ',
      'matriz-v/0-0 | matriz-v | V, filas 0 a 3 y columnas 0 a 1 | 6 de 8 en la mesa | Han cambiado en la mesa: 0 | alimenta mesa: Algunos de sus números están allí.',
      'matriz-v/1-0 | matriz-v | V, filas 4 a 7 y columnas 0 a 1 | 0 de 8 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-v/2-0 | matriz-v | V, filas 8 a 11 y columnas 0 a 1 | 0 de 8 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-r | suelta | Lo que se sabe de cada consulta | 12 × 2, 24 números | Han salido del estante: 0; Han vuelto: 0; Veces que ha salido cada número: 0,0 | ',
      'matriz-r/0-0 | matriz-r | R, filas 0 a 3 y columnas 0 a 1 | 2 de 8 en la mesa | Han cambiado en la mesa: 2 | alimenta mesa: Algunos de sus números están allí.',
      'matriz-r/1-0 | matriz-r | R, filas 4 a 7 y columnas 0 a 1 | 0 de 8 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-r/2-0 | matriz-r | R, filas 8 a 11 y columnas 0 a 1 | 0 de 8 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-o | suelta | La salida | 12 × 2, 24 números | Han salido del estante: 0; Han vuelto: 0; Veces que ha salido cada número: 0,0 | ',
      'matriz-o/0-0 | matriz-o | O, filas 0 a 3 y columnas 0 a 1 | 2 de 8 en la mesa | Han cambiado en la mesa: 2 | alimenta mesa: Algunos de sus números están allí.',
      'matriz-o/1-0 | matriz-o | O, filas 4 a 7 y columnas 0 a 1 | 0 de 8 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-o/2-0 | matriz-o | O, filas 8 a 11 y columnas 0 a 1 | 0 de 8 en la mesa | Han cambiado en la mesa: 0 | ',
      'resumen | suelta | La softmax, sobre la marcha | Consulta 0, clave 2 | Parecido: 0,537; El mayor hasta ahora: 0,849; Suma: 2,725 | describe matriz-r: Es la fila de la última consulta.',
      'grafico | suelta | Los programas que han acabado | 0 programas |  | ',
    ]);
  });

  it('dos atenciones acabadas', () => {
    expect(
      piezas(
        hacer(
          atender({ tesela: 4 }),
          HASTA_EL_FINAL,
          cambiar({ mando: 'manera', a: 'sin-guardar' }),
          HASTA_EL_FINAL,
        ).estado,
      ).map(ficha),
    ).toEqual([
      'programa | suelta | El programa | Atención que no guarda los parecidos, por teselas de 4 × 4 | Vueltas hechas: 144 de 144 | necesita mesa: Solo puede hacer cuentas con lo que hay en ella.',
      'bucle-0 | programa | El bucle `it` | `it = 0` | Vueltas: 3 | controla bucle-1: Por cada vuelta suya, el de dentro las da todas.',
      'bucle-1 | programa | El bucle `jt` | `jt = 0` | Vueltas: 3 | controla bucle-2: Por cada vuelta suya, el de dentro las da todas.',
      'bucle-2 | programa | El bucle `i` | `i = 0` | Vueltas: 4 | controla bucle-3: Por cada vuelta suya, el de dentro las da todas.',
      'bucle-3 | programa | El bucle `j` | `j = 0` | Vueltas: 4 | ',
      'mando-manera | programa | Qué se hace con los parecidos | No se guardan |  | ',
      'mando-tesela | programa | El lado de la tesela | 4 |  | ',
      'mando-posiciones | programa | Cuántas posiciones hay | 12 |  | ',
      'mesa | suelta | La mesa | 25 de 25 sitios ocupados | De Q: 2; De K: 8; De V: 8; De R: 3; De O: 4; Han cambiado y hay que devolverlos: 0; Han llegado: 636; Han vuelto: 144 | ',
      'mando-sitio | mesa | Cuánto cabe en la mesa | 25 números |  | ',
      'mando-sitio-grande | mesa | Cuánto cabe en la mesa grande | No hay |  | ',
      'matriz-q | suelta | Las consultas | 12 × 2, 24 números | Han salido del estante: 72; Han vuelto: 0; Veces que ha salido cada número: 3,0 | ',
      'matriz-q/0-0 | matriz-q | Q, filas 0 a 3 y columnas 0 a 1 | 0 de 8 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-q/1-0 | matriz-q | Q, filas 4 a 7 y columnas 0 a 1 | 0 de 8 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-q/2-0 | matriz-q | Q, filas 8 a 11 y columnas 0 a 1 | 2 de 8 en la mesa | Han cambiado en la mesa: 0 | alimenta mesa: Algunos de sus números están allí.',
      'matriz-k | suelta | Las claves | 12 × 2, 24 números | Han salido del estante: 234; Han vuelto: 0; Veces que ha salido cada número: 9,8 | ',
      'matriz-k/0-0 | matriz-k | K, filas 0 a 3 y columnas 0 a 1 | 0 de 8 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-k/1-0 | matriz-k | K, filas 4 a 7 y columnas 0 a 1 | 0 de 8 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-k/2-0 | matriz-k | K, filas 8 a 11 y columnas 0 a 1 | 8 de 8 en la mesa | Han cambiado en la mesa: 0 | alimenta mesa: Algunos de sus números están allí.',
      'matriz-v | suelta | Los valores | 12 × 2, 24 números | Han salido del estante: 234; Han vuelto: 0; Veces que ha salido cada número: 9,8 | ',
      'matriz-v/0-0 | matriz-v | V, filas 0 a 3 y columnas 0 a 1 | 0 de 8 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-v/1-0 | matriz-v | V, filas 4 a 7 y columnas 0 a 1 | 0 de 8 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-v/2-0 | matriz-v | V, filas 8 a 11 y columnas 0 a 1 | 8 de 8 en la mesa | Han cambiado en la mesa: 0 | alimenta mesa: Algunos de sus números están allí.',
      'matriz-r | suelta | Lo que se sabe de cada consulta | 12 × 2, 24 números | Han salido del estante: 48; Han vuelto: 72; Veces que ha salido cada número: 2,0 | ',
      'matriz-r/0-0 | matriz-r | R, filas 0 a 3 y columnas 0 a 1 | 0 de 8 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-r/1-0 | matriz-r | R, filas 4 a 7 y columnas 0 a 1 | 0 de 8 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-r/2-0 | matriz-r | R, filas 8 a 11 y columnas 0 a 1 | 3 de 8 en la mesa | Han cambiado en la mesa: 0 | alimenta mesa: Algunos de sus números están allí.',
      'matriz-o | suelta | La salida | 12 × 2, 24 números | Han salido del estante: 48; Han vuelto: 72; Veces que ha salido cada número: 2,0 | ',
      'matriz-o/0-0 | matriz-o | O, filas 0 a 3 y columnas 0 a 1 | 0 de 8 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-o/1-0 | matriz-o | O, filas 4 a 7 y columnas 0 a 1 | 0 de 8 en la mesa | Han cambiado en la mesa: 0 | ',
      'matriz-o/2-0 | matriz-o | O, filas 8 a 11 y columnas 0 a 1 | 4 de 8 en la mesa | Han cambiado en la mesa: 0 | alimenta mesa: Algunos de sus números están allí.',
      'resumen | suelta | La softmax, sobre la marcha | Consulta 11, clave 11 | Parecido: −0,057; El mayor hasta ahora: 0,286; Suma: 10,140 | describe matriz-r: Es la fila de la última consulta.',
      'grafico | suelta | Los programas que han acabado | 2 programas |  | ',
      'vuelta-atencion-12-guardada-4-25 | grafico | Atención que guarda los parecidos, por teselas de 4 × 4 | 1032 viajes | Cabían en la mesa: 25; Traídos: 624; Devueltos: 408; FLOP por byte: 0,28; Techo de la memoria con esos FLOP por byte: 27,9 GFLOP/s; Ocupa en el estante la matriz de parecidos: 576 B | ',
      'vuelta-atencion-12-sin-guardar-4-25 | grafico | Atención que no guarda los parecidos, por teselas de 4 × 4 | 780 viajes | Cabían en la mesa: 25; Traídos: 636; Devueltos: 144; FLOP por byte: 0,37; Techo de la memoria con esos FLOP por byte: 36,9 GFLOP/s | ',
    ]);
  });
});

it('cada pieza se explica', () => {
  const explicaciones: Record<string, string> = {};
  for (const { id, explicacion } of [
    multiplicar({ tesela: 3 }, { sitios: [25, 300] }),
    atender(),
    atender({ manera: 'sin-guardar', tesela: 4 }),
    hacer(multiplicar(), HASTA_EL_FINAL).estado,
  ].flatMap(piezas))
    explicaciones[id.replace(/\/.*/u, '/…')] ??= explicacion;
  expect(explicaciones).toEqual({
    programa:
      'Los bucles que multiplican A por B y dejan el resultado en C. El orden y las teselas no cambian ninguna cuenta. Cambian cuándo se hace cada una, y con eso, cuántas veces hay que volver al estante.',
    'bucle-0': 'Recorre las filas de A y de C. Salta de tesela en tesela.',
    'bucle-1': 'Recorre las columnas de B y de C. Salta de tesela en tesela.',
    'bucle-2': 'Recorre las columnas de A y las filas de B. Salta de tesela en tesela.',
    'bucle-3': 'Recorre las columnas de A y las filas de B. Va de uno en uno.',
    'bucle-4': 'Recorre las filas de A y de C. Va de uno en uno.',
    'bucle-5': 'Recorre las columnas de B y de C. Va de uno en uno.',
    'mando-orden':
      'Hay seis, y los seis dan el mismo resultado. Mientras gira el último, una de las tres matrices no cambia de sitio. Si su tesela cabe en la mesa, conviene que sea C, porque sus números van y vuelven. Si no cabe, C es la peor. Las bibliotecas de una CPU dejan quieta la de A: con C, cada número se lee y se escribe en la L2, y esa ida y vuelta les cuesta más.',
    'mando-tesela':
      'Con el doble de lado, los mismos números sirven para el doble de cuentas. Eso vale mientras quepan en la mesa la tesela que se queda quieta y lo que hace falta de las otras.',
    'mando-grande':
      'Con dos mesas hacen falta dos tamaños. La tesela grande se queda en la mesa grande, y dentro de ella se trabaja con la pequeña.',
    mesa: 'El único sitio donde se pueden hacer cuentas. Cuando está llena y hace falta un número más, sale el que lleva más tiempo sin usarse.',
    'mando-sitio':
      'En la GPU, hace de mesa la memoria compartida de un SM. Tiene un tamaño fijo, y aquí se puede cambiar para ver qué pasa.',
    'mando-sitio-grande':
      'Un segundo sitio entre la mesa y el estante, más grande y más lejos. En la GPU hace de mesa grande la caché L2.',
    'mesa-grande': 'Guarda lo que no cabe en la pequeña, para no tener que ir hasta el estante.',
    'matriz-a': 'La primera de las dos que se multiplican. Solo se lee.',
    'matriz-a/…':
      'Un trozo de la matriz tal como está en el estante. Los números que están en la mesa son una copia, y si allí cambian, esta se queda vieja hasta que vuelvan.',
    'matriz-b': 'La segunda de las dos que se multiplican. Solo se lee.',
    'matriz-b/…':
      'Un trozo de la matriz tal como está en el estante. Los números que están en la mesa son una copia, y si allí cambian, esta se queda vieja hasta que vuelvan.',
    'matriz-c':
      'El resultado. Cada número se cambia muchas veces, y por cada viaje de ida hace otro de vuelta.',
    'matriz-c/…':
      'Un trozo de la matriz tal como está en el estante. Los números que están en la mesa son una copia, y si allí cambian, esta se queda vieja hasta que vuelvan.',
    cota: 'Una línea que no puede cruzar ningún orden de los bucles. Se mira el trabajo por ratos en los que se traen 650 números. Con los 325 que ya hubiera, en un rato pasan por la mesa 975 como mucho, y con ellos no se pueden hacer más de 5859 cuentas. De ahí sale cuántos ratos hacen falta.',
    grafico:
      'A lo ancho, el lado de la tesela. A lo alto, los viajes que ha hecho cada programa entre el estante y la mesa.',
    'mando-manera':
      'Hay uno por cada pareja de consulta y clave. Se pueden escribir todos antes de usarlos, o gastar cada uno en cuanto se calcula.',
    'mando-posiciones':
      'En un modelo de lenguaje es el largo del texto. Con el doble de posiciones hay cuatro veces más parecidos.',
    'matriz-q': 'Una fila por posición: lo que busca cada una.',
    'matriz-q/…':
      'Un trozo de la matriz tal como está en el estante. Los números que están en la mesa son una copia, y si allí cambian, esta se queda vieja hasta que vuelvan.',
    'matriz-k': 'Una fila por posición: con lo que se compara cada consulta.',
    'matriz-k/…':
      'Un trozo de la matriz tal como está en el estante. Los números que están en la mesa son una copia, y si allí cambian, esta se queda vieja hasta que vuelvan.',
    'matriz-v': 'Una fila por posición: lo que aporta cada una si su clave se parece a la consulta.',
    'matriz-v/…':
      'Un trozo de la matriz tal como está en el estante. Los números que están en la mesa son una copia, y si allí cambian, esta se queda vieja hasta que vuelvan.',
    'matriz-s':
      'Un número por cada pareja de consulta y clave. Crece con el cuadrado de las posiciones y no forma parte del resultado: se escribe para usarla una vez y tirarla.',
    'matriz-s/…':
      'Un trozo de la matriz tal como está en el estante. Los números que están en la mesa son una copia, y si allí cambian, esta se queda vieja hasta que vuelvan.',
    'matriz-r':
      'El mayor parecido que ha salido y la suma de las exponenciales. Con esos dos números se puede hacer la softmax sin tener la fila delante.',
    'matriz-r/…':
      'Un trozo de la matriz tal como está en el estante. Los números que están en la mesa son una copia, y si allí cambian, esta se queda vieja hasta que vuelvan.',
    'matriz-o': 'Una fila por posición: la media de los valores, con sus pesos.',
    'matriz-o/…':
      'Un trozo de la matriz tal como está en el estante. Los números que están en la mesa son una copia, y si allí cambian, esta se queda vieja hasta que vuelvan.',
    resumen:
      'Una softmax divide cada exponencial entre la suma de todas, y antes les resta el mayor. Si llega uno mayor que el de antes, lo sumado se multiplica por una sola exponencial y queda como si se hubiera restado ese desde el principio.',
    'vuelta-producto-6-ijk-1-0-25':
      'Con cada viaje se hacen unas cuantas operaciones. Repartidas entre los bytes que se mueven, son el sitio que le toca en la lámina del tejado.',
  });
});

it('lo que no está en la mesa no se puede examinar', () => {
  for (const id of [
    'mesa-grande',
    'resumen',
    'matriz-s',
    'matriz-a/2-0',
    'matriz-a/0-2',
    'bucle-3',
    'mando-manera',
    'vuelta-nada',
    'nada',
  ]) {
    expect(motor.examinar(multiplicar(), id)).toBeNull();
  }
  expect(motor.examinar(atender(), 'cota')).toBeNull();
  expect(motor.examinar(atender(), 'resumen')).toBeNull();
});
