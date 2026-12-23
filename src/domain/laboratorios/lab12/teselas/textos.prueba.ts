/** Lo que se lee en cada paso, de principio a fin, en montajes pequeños que se pueden seguir a mano. */
import { describe, expect, it } from 'vitest';
import { decimal } from '../comun/cifras.ts';
import { HASTA_EL_FINAL, atender, avanzar, cambiar, hacer, multiplicar } from './_pruebas/historia.ts';
import { enLista, entero } from './textos.ts';

describe('lo que se cuenta', () => {
  it('una cuenta detrás de otra, sin trocear', () => {
    expect(
      hacer(
        multiplicar(),
        avanzar(2),
        avanzar(2),
        avanzar(1),
        avanzar(1),
        avanzar(1),
        avanzar(1),
        avanzar(2),
        avanzar(2),
        avanzar(0),
        HASTA_EL_FINAL,
        HASTA_EL_FINAL,
      ).relato,
    ).toEqual([
      '· Haz la cuenta siguiente',
      '`C[0][0] += A[0][0] * B[0][0]`. Hay que traer 1 de A, 1 de B y 1 de C. [programa, matriz-a, matriz-b, matriz-c]',
      '· Haz la cuenta siguiente',
      '`C[0][0] += A[0][1] * B[1][0]`. Hay que traer 1 de A y 1 de B. [programa, matriz-a, matriz-b]',
      '· Sigue hasta que el bucle `j` acabe una vuelta',
      'Son 4 cuentas. Se traen 4 de A y 4 de B. [programa, matriz-a, matriz-b]',
      '· Sigue hasta que el bucle `j` acabe una vuelta',
      'Son 6 cuentas. Se traen 6 de B y 1 de C. [programa, matriz-b, matriz-c]',
      '· Sigue hasta que el bucle `j` acabe una vuelta',
      'Son 6 cuentas. Se traen 6 de B y 1 de C. [programa, matriz-b, matriz-c]',
      '· Sigue hasta que el bucle `j` acabe una vuelta',
      'Son 6 cuentas. Se traen 6 de B y 1 de C. Vuelve 1 de C. [programa, matriz-b, matriz-c]',
      '· Haz la cuenta siguiente',
      '`C[0][4] += A[0][0] * B[0][4]`. Hay que traer 1 de B y 1 de C. Para hacerle sitio salen `B[2][1]` y `B[3][1]`, que son los que llevan más tiempo sin usarse. No han cambiado, así que no hay que devolver nada. [programa, matriz-b, matriz-c]',
      '· Haz la cuenta siguiente',
      '`C[0][4] += A[0][1] * B[1][4]`. Hay que traer 1 de B. Para hacerle sitio sale `B[4][1]`, que es el que lleva más tiempo sin usarse. No ha cambiado, así que no hay que devolverlo. [programa, matriz-b]',
      '· Sigue hasta que el bucle `i` acabe una vuelta',
      'Son 10 cuentas. Se traen 10 de B y 1 de C. Vuelven 2 de C. [programa, matriz-b, matriz-c]',
      '· Haz lo que falta del programa',
      'Son 180 cuentas. Se traen 30 de A, 180 de B y 30 de C. Vuelven 33 de C. [programa, matriz-a, matriz-b, matriz-c]',
      'El programa ha acabado. Del estante han salido 288 números y han vuelto 36: 324 viajes. Con 25 sitios, en ningún orden se puede hacer trayendo menos de 108, y este ha traído 2,7 veces esos. [grafico]',
      '· Haz lo que falta del programa',
      'El programa ya ha acabado. Cambia algo para empezar otra vez.',
    ]);
  });

  it('por teselas de uno y de dos tamaños', () => {
    expect(
      hacer(
        multiplicar({ tesela: 3 }),
        avanzar(3),
        avanzar(2),
        HASTA_EL_FINAL,
        cambiar({ mando: 'tesela', a: 1 }),
        cambiar({ mando: 'grande', a: 3 }),
        HASTA_EL_FINAL,
        cambiar({ mando: 'grande', a: 0 }),
        cambiar({ mando: 'tesela', a: 3 }),
        HASTA_EL_FINAL,
      ).relato,
    ).toEqual([
      '· Sigue hasta que el bucle `k` acabe una vuelta',
      'Son 9 cuentas. Se traen 3 de A, 3 de B y 9 de C. [programa, matriz-a, matriz-b, matriz-c]',
      '· Sigue hasta que el bucle `kt` acabe una vuelta',
      'Son 18 cuentas. Se traen 6 de A y 6 de B. [programa, matriz-a, matriz-b]',
      '· Haz lo que falta del programa',
      'Son 189 cuentas. Se traen 63 de A, 63 de B y 27 de C. Vuelven 36 de C. [programa, matriz-a, matriz-b, matriz-c]',
      'El programa ha acabado. Del estante han salido 180 números y han vuelto 36: 216 viajes. Con 25 sitios, en ningún orden se puede hacer trayendo menos de 108, y este ha traído 1,7 veces esos. [grafico]',
      '· No trocees',
      'Ahora no se trocea: se va número a número por las matrices enteras. La mesa se vacía y se empieza otra vez. [programa]',
      '· Trocea también en teselas de 3 × 3',
      'Ahora se trocea dos veces: primero en teselas de 3 × 3, para la mesa grande, y cada una de ellas en otras más pequeñas, para la pequeña. La mesa se vacía y se empieza otra vez. [programa]',
      '· Haz lo que falta del programa',
      'Son 216 cuentas. Se traen 72 de A, 72 de B y 72 de C. Vuelven 72 de C. [programa, matriz-a, matriz-b, matriz-c]',
      'El programa ha acabado. Del estante han salido 216 números y han vuelto 72: 288 viajes. Con 25 sitios, en ningún orden se puede hacer trayendo menos de 108, y este ha traído 2,0 veces esos. Son 1,3 veces más viajes que antes. [grafico]',
      '· Trocea una sola vez',
      'Ahora se trocea una sola vez. La mesa se vacía y se empieza otra vez. [programa]',
      '· Trocea en teselas de 3 × 3',
      'Ahora se trabaja por teselas de 3 × 3. La de C se queda quieta mientras pasan las otras. Con lo que hace falta de A y de B son 19 números, y en la mesa caben 25. La mesa se vacía y se empieza otra vez. [programa]',
      '· Haz lo que falta del programa',
      'Son 216 cuentas. Se traen 72 de A, 72 de B y 36 de C. Vuelven 36 de C. [programa, matriz-a, matriz-b, matriz-c]',
      'El programa ha acabado. Del estante han salido 180 números y han vuelto 36: 216 viajes. Con 25 sitios, en ningún orden se puede hacer trayendo menos de 108, y este ha traído 1,7 veces esos. Son 1,3 veces menos viajes que antes. Su punto ya estaba puesto.',
    ]);
  });

  it('otros órdenes y otras mesas', () => {
    expect(
      hacer(
        multiplicar({ tesela: 3 }),
        HASTA_EL_FINAL,
        cambiar({ mando: 'orden', a: 'kij' }),
        HASTA_EL_FINAL,
        cambiar({ mando: 'orden', a: 'jki' }),
        HASTA_EL_FINAL,
        cambiar({ mando: 'sitio', a: 36 }),
        HASTA_EL_FINAL,
        cambiar({ mando: 'sitio-grande', a: 300 }),
        avanzar(2),
        HASTA_EL_FINAL,
        cambiar({ mando: 'sitio-grande', a: 0 }),
      ).relato,
    ).toEqual([
      '· Haz lo que falta del programa',
      'Son 216 cuentas. Se traen 72 de A, 72 de B y 36 de C. Vuelven 36 de C. [programa, matriz-a, matriz-b, matriz-c]',
      'El programa ha acabado. Del estante han salido 180 números y han vuelto 36: 216 viajes. Con 25 sitios, en ningún orden se puede hacer trayendo menos de 108, y este ha traído 1,7 veces esos. [grafico]',
      '· Pon los bucles en el orden `k`, `i` y `j`',
      'Ahora los bucles van en el orden `k`, `i` y `j`. Lo que se queda quieto mientras gira el último es A. Son las mismas cuentas en otro orden. La mesa se vacía y se empieza otra vez. [programa]',
      '· Haz lo que falta del programa',
      'Son 216 cuentas. Se traen 36 de A, 72 de B y 72 de C. Vuelven 72 de C. [programa, matriz-a, matriz-b, matriz-c]',
      'El programa ha acabado. Del estante han salido 180 números y han vuelto 72: 252 viajes. Con 25 sitios, en ningún orden se puede hacer trayendo menos de 108, y este ha traído 1,7 veces esos. Son 1,2 veces más viajes que antes. [grafico]',
      '· Pon los bucles en el orden `j`, `k` e `i`',
      'Ahora los bucles van en el orden `j`, `k` e `i`. Lo que se queda quieto mientras gira el último es B. Son las mismas cuentas en otro orden. La mesa se vacía y se empieza otra vez. [programa]',
      '· Haz lo que falta del programa',
      'Son 216 cuentas. Se traen 72 de A, 36 de B y 72 de C. Vuelven 72 de C. [programa, matriz-a, matriz-b, matriz-c]',
      'El programa ha acabado. Del estante han salido 180 números y han vuelto 72: 252 viajes. Con 25 sitios, en ningún orden se puede hacer trayendo menos de 108, y este ha traído 1,7 veces esos. Son casi los mismos viajes que antes. [grafico]',
      '· Pon una mesa donde quepan 36 números',
      'En la mesa caben ahora 36 números, y antes cabían 25. La mesa se vacía y se empieza otra vez. [mesa]',
      '· Haz lo que falta del programa',
      'Son 216 cuentas. Se traen 72 de A, 36 de B y 72 de C. Vuelven 72 de C. [programa, matriz-a, matriz-b, matriz-c]',
      'El programa ha acabado. Del estante han salido 180 números y han vuelto 72: 252 viajes. Con 36 sitios, en ningún orden se puede hacer trayendo menos de 108, y este ha traído 1,7 veces esos. Son casi los mismos viajes que antes. [grafico]',
      '· Pon detrás una mesa donde quepan 300 números',
      'Entre la mesa y el estante hay ahora otra mesa, donde caben 300 números. La mesa se vacía y se empieza otra vez. [mesa-grande]',
      '· Sigue hasta que el bucle `it` acabe una vuelta',
      'Son 27 cuentas. A la mesa pequeña: se traen 9 de A, 9 de B y 9 de C. A la grande, desde el estante: se traen 9 de A, 9 de B y 9 de C. [programa, mesa, matriz-a, matriz-b, matriz-c]',
      '· Haz lo que falta del programa',
      'Son 189 cuentas. A la mesa pequeña: se traen 63 de A, 27 de B y 63 de C. Vuelven 72 de C. A la grande, desde el estante: se traen 27 de A, 27 de B y 27 de C. Vuelven 36 de C. [programa, mesa, matriz-a, matriz-b, matriz-c]',
      'El programa ha acabado. Del estante han salido 108 números y han vuelto 36: 144 viajes. Con 336 sitios, en ningún orden se puede hacer trayendo menos de 108, y este ha traído justo esos. Son 1,8 veces menos viajes que antes. [grafico]',
      '· Quita la mesa grande',
      'Ahora hay una sola mesa. La mesa se vacía y se empieza otra vez. [mesa]',
    ]);
  });

  it('con la mesa grande ya puesta, cambiarla por otra señala a la grande y no a la pequeña', () => {
    // Lo encontró la CI con la semilla 1159642799: la pequeña estaba vacía, y con otra detrás sigue igual.
    const { relato } = hacer(
      multiplicar({ tesela: 3 }, { sitios: [25, 450] }),
      cambiar({ mando: 'sitio-grande', a: 600 }),
    );
    expect(relato).toEqual([
      '· Pon detrás una mesa donde quepan 600 números',
      'En la mesa grande caben ahora 600 números, y antes cabían 450. La mesa se vacía y se empieza otra vez. [mesa-grande]',
    ]);
  });

  it('con dos mesas, una matriz de la que no sale nada del estante no se señala', () => {
    const { relato } = hacer(
      multiplicar({ tesela: 3 }, { sitios: [25, 300] }),
      avanzar(0),
      avanzar(3),
      avanzar(5),
    );
    expect(relato.filter((linea) => !linea.startsWith('·'))).toEqual([
      'Son 108 cuentas. A la mesa pequeña: se traen 36 de A, 36 de B y 18 de C. Vuelven 9 de C. A la grande, desde el estante: se traen 18 de A, 36 de B y 18 de C. [programa, mesa, matriz-a, matriz-b, matriz-c]',
      'Son 9 cuentas. A la mesa pequeña: se traen 3 de A, 3 de B y 9 de C. Vuelven 4 de C. A la grande, desde el estante: se traen 3 de A y 9 de C. [programa, mesa, matriz-a, matriz-c]',
      '`C[3][0] += A[3][1] * B[1][0]`. Hay que traer 1 de A y 1 de B. Para hacerle sitio salen `C[1][4]` y `A[1][5]`, que son los que llevan más tiempo sin usarse. 1 ha cambiado y vuelve a la mesa grande. [programa, mesa, matriz-a]',
    ]);
  });

  it('la atención que guarda los parecidos', () => {
    expect(
      hacer(
        atender(),
        avanzar(2),
        avanzar(1),
        avanzar(0),
        avanzar(2),
        avanzar(2),
        avanzar(0),
        avanzar(2),
        HASTA_EL_FINAL,
      ).relato,
    ).toEqual([
      '· Haz la cuenta siguiente',
      'Se calcula el parecido de la consulta 0 con la clave 0, se apunta en `S[0][0]` y se mira si es el mayor de la fila. Hay que traer 2 de Q y 2 de K. [programa, matriz-q, matriz-k]',
      '· Sigue hasta que el bucle `i` acabe una vuelta',
      'Son 11 parejas. Se traen 22 de K. Vuelven 4 de S. [programa, matriz-k, matriz-s]',
      '· Sigue hasta que el bucle `k` acabe una vuelta',
      'Son 132 parejas. Se traen 22 de Q y 264 de K. Vuelven 132 de S y 11 de R. [programa, matriz-q, matriz-k, matriz-s, matriz-r]',
      '· Haz la cuenta siguiente',
      'La softmax le resta a `S[0][0]` el mayor de su fila, lo cambia por su exponencial y la suma al total. Hay que traer 1 de S y 1 de R. Para hacerle sitio salen `S[11][4]`, `K[5][0]` y `K[5][1]`, que son los que llevan más tiempo sin usarse. 1 ha cambiado y vuelve al estante. [programa, matriz-s, matriz-r]',
      '· Haz la cuenta siguiente',
      'La softmax le resta a `S[0][1]` el mayor de su fila, lo cambia por su exponencial y la suma al total. Hay que traer 1 de S. Para hacerle sitio sale `S[11][5]`, que es el que lleva más tiempo sin usarse. Ha cambiado y vuelve al estante. [programa, matriz-s]',
      '· Sigue hasta que el bucle `k` acabe una vuelta',
      'Son 142 parejas. Se traen 142 de S y 11 de R. Vuelven 129 de S y 11 de R. [programa, matriz-s, matriz-r]',
      '· Haz la cuenta siguiente',
      'El valor 0 se suma a la salida de la consulta 0 con su peso, `S[0][0]`. Hay que traer 2 de V, 1 de S y 1 de R. Para hacerle sitio salen 6 números, que son los que llevan más tiempo sin usarse. Han cambiado todos y vuelven al estante. [programa, matriz-v, matriz-s, matriz-r]',
      '· Haz lo que falta del programa',
      'Son 143 parejas. Se traen 286 de V, 143 de S y 11 de R. Vuelven 15 de S, 2 de R y 24 de O. [programa, matriz-v, matriz-s, matriz-r, matriz-o]',
      'El programa ha acabado. Del estante han salido 912 números y han vuelto 336: 1248 viajes. [grafico]',
    ]);
  });

  it('la atención que no los guarda', () => {
    expect(
      hacer(
        atender({ manera: 'sin-guardar', tesela: 4 }),
        avanzar(3),
        avanzar(3),
        avanzar(2),
        avanzar(1),
        avanzar(0),
        HASTA_EL_FINAL,
        cambiar({ mando: 'tesela', a: 2 }),
        HASTA_EL_FINAL,
        cambiar({ mando: 'posiciones', a: 24 }),
        cambiar({ mando: 'manera', a: 'guardada' }),
        cambiar({ mando: 'manera', a: 'sin-guardar' }),
      ).relato,
    ).toEqual([
      '· Haz la cuenta siguiente',
      'La consulta 0 se compara con la clave 0, y el valor 0 se suma a la salida con ese peso. Hay que traer 2 de Q, 2 de K y 2 de V. [programa, matriz-q, matriz-k, matriz-v]',
      '· Haz la cuenta siguiente',
      'La consulta 0 se compara con la clave 1, y el valor 1 se suma a la salida con ese peso. Hay que traer 2 de K y 2 de V. [programa, matriz-k, matriz-v]',
      '· Sigue hasta que el bucle `i` acabe una vuelta',
      'Son 2 parejas. Se traen 4 de K y 4 de V. [programa, matriz-k, matriz-v]',
      '· Sigue hasta que el bucle `jt` acabe una vuelta',
      'Son 12 parejas. Se traen 6 de Q, 18 de K y 18 de V. Vuelven 5 de R y 4 de O. [programa, matriz-q, matriz-k, matriz-v, matriz-r, matriz-o]',
      '· Sigue hasta que el bucle `it` acabe una vuelta',
      'Son 32 parejas. Se traen 16 de Q, 52 de K, 52 de V, 16 de R y 16 de O. Vuelven 16 de R y 16 de O. [programa, matriz-q, matriz-k, matriz-v, matriz-r, matriz-o]',
      '· Haz lo que falta del programa',
      'Son 96 parejas. Se traen 48 de Q, 156 de K, 156 de V, 32 de R y 32 de O. Vuelven 51 de R y 52 de O. [programa, matriz-q, matriz-k, matriz-v, matriz-r, matriz-o]',
      'El programa ha acabado. Del estante han salido 636 números y han vuelto 144: 780 viajes. [grafico]',
      '· Trocea en teselas de 2 × 2',
      'Ahora se cogen las consultas y las claves de 2 en 2. La mesa se vacía y se empieza otra vez. [programa]',
      '· Haz lo que falta del programa',
      'Son 144 parejas. Se traen 24 de Q, 144 de K y 144 de V. Vuelven 24 de R y 24 de O. [programa, matriz-q, matriz-k, matriz-v, matriz-r, matriz-o]',
      'El programa ha acabado. Del estante han salido 312 números y han vuelto 48: 360 viajes. Son 2,2 veces menos viajes que antes. [grafico]',
      '· Pon 24 posiciones',
      'Ahora hay 24 posiciones. Todos los parecidos son 576 números. La mesa se vacía y se empieza otra vez. [programa]',
      '· Guarda la matriz de parecidos',
      'Ahora se escribe la matriz de parecidos entera, se le pasa la softmax y después se usa. La mesa se vacía y se empieza otra vez. [programa]',
      '· No guardes la matriz de parecidos',
      'Ahora no se guarda la matriz de parecidos. Cada parecido se usa en cuanto se calcula, y de cada consulta solo se apuntan el mayor y la suma. La mesa se vacía y se empieza otra vez. [programa]',
    ]);
  });

  it('lo que no se puede hacer', () => {
    expect(
      hacer(
        multiplicar(),
        cambiar({ mando: 'manera', a: 'guardada' }),
        cambiar({ mando: 'posiciones', a: 24 }),
        cambiar({ mando: 'tesela', a: 4 }),
        cambiar({ mando: 'tesela', a: 1 }),
        cambiar({ mando: 'sitio', a: 26 }),
        cambiar({ mando: 'sitio-grande', a: 0 }),
      ).relato,
    ).toEqual([
      '· Guarda la matriz de parecidos',
      'Este programa no tiene eso.',
      '· Pon 24 posiciones',
      'Este programa no tiene eso.',
      '· Trocea en teselas de 4 × 4',
      'Así no se puede trocear: las teselas tienen que caber un número justo de veces en la matriz, y las pequeñas en las grandes.',
      '· No trocees',
      'El programa ya estaba así.',
      '· Pon una mesa donde quepan 26 números',
      'Ese tamaño no está entre los que se pueden poner.',
      '· Quita la mesa grande',
      'El programa ya estaba así.',
    ]);
  });
});

it('una lista se lee como en una frase', () => {
  expect([[], ['A'], ['A', 'B'], ['A', 'B', 'C'], ['`k`', '`i`']].map(enLista)).toEqual([
    '',
    'A',
    'A y B',
    'A, B y C',
    '`k` e `i`',
  ]);
});

it('un entero se escribe como en el resto del libro, tenga las cifras que tenga', () => {
  for (const valor of [0, 7, 9999, 10_000, 65_536, 2.4, -3]) expect(entero(valor)).toBe(decimal(valor, 0));
  expect([9999, 10_000].map(entero)).toEqual(['9999', '10\u202F000']);
});
