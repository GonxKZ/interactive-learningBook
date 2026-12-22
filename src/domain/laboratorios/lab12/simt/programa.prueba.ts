import { describe, expect, it } from 'vitest';
import { analizar } from './lenguaje/analizar.ts';
import { traducir } from './programa.ts';

/**
 * Las instrucciones de un kernel, una por línea: número, texto, a dónde va y, en las condiciones, a
 * dónde si es falsa y dónde se vuelven a juntar los carriles.
 */
function instrucciones(cuerpo: string): string[] {
  const fuente = `__global__ void f(int *a) { int x = a[0]; ${cuerpo} }`;
  const analisis = analizar(fuente);
  if (!analisis.ok) throw new Error(analisis.error.mensaje);
  return traducir(analisis.kernel).map(({ operacion, sigue, lugar }, numero) => {
    const texto = `${numero} ${fuente.slice(lugar.desde, lugar.hasta)} → ${sigue}`;
    return operacion.tipo === 'salto' ? `${texto}, no ${operacion.sino}, cita ${operacion.cita}` : texto;
  });
}

describe('las instrucciones de un kernel', () => {
  it('un `if` se junta al acabar, tenga o no `else`', () => {
    expect(instrucciones('if (x) x = 1; else x = 2; x = 3;')).toEqual([
      '0 int x = a[0] → 1',
      '1 x → 2, no 3, cita 4',
      '2 x = 1 → 4',
      '3 x = 2 → 4',
      '4 x = 3 → 5',
    ]);
    expect(instrucciones('if (x) x = 1;')).toEqual([
      '0 int x = a[0] → 1',
      '1 x → 2, no 3, cita 3',
      '2 x = 1 → 3',
    ]);
  });

  it('un bucle se junta a la salida', () => {
    expect(instrucciones('for (int k = 0; k < x; k++) { x = 1; } x = 2;')).toEqual([
      '0 int x = a[0] → 1',
      '1 int k = 0 → 2',
      '2 k < x → 3, no 5, cita 5',
      '3 x = 1 → 4',
      '4 k++ → 2',
      '5 x = 2 → 6',
    ]);
  });

  it('un `continue` va al paso del `for`, y un `break` retrasa la cita hasta la salida del bucle', () => {
    expect(instrucciones('for (; x < 9; x++) { if (x == 3) continue; if (x == 5) break; x = 7; }')).toEqual([
      '0 int x = a[0] → 1',
      '1 x < 9 → 2, no 8, cita 8',
      '2 x == 3 → 3, no 4, cita 8',
      '3 continue; → 7',
      '4 x == 5 → 5, no 6, cita 8',
      '5 break; → 8',
      '6 x = 7 → 7',
      '7 x++ → 1',
    ]);
  });

  it('a quien se va con un `return` no se le espera, y los demás se juntan en cuanto pueden', () => {
    expect(instrucciones('if (x) { if (x > 2) return; x = 1; } x = 3;')).toEqual([
      '0 int x = a[0] → 1',
      '1 x → 2, no 5, cita 5',
      '2 x > 2 → 3, no 4, cita null',
      '3 return; → 4',
      '4 x = 1 → 5',
      '5 x = 3 → 6',
    ]);
  });

  it('dentro de una rama que acaba en `return`, los carriles se juntan antes de salir', () => {
    expect(instrucciones('if (x) { if (x > 2) x = 1; x = 2; return; } x = 3;').slice(1)).toEqual([
      '1 x → 2, no 6, cita null',
      '2 x > 2 → 3, no 4, cita 4',
      '3 x = 1 → 4',
      '4 x = 2 → 5',
      '5 return; → 6',
      '6 x = 3 → 7',
    ]);
  });

  it('en una rama que acaba en `return`, los que se van antes tampoco cuentan', () => {
    expect(
      instrucciones('if (x) { if (x > 2) { if (x > 3) return; x = 1; } x = 2; return; } x = 3;'),
    ).toEqual([
      '0 int x = a[0] → 1',
      '1 x → 2, no 8, cita null',
      '2 x > 2 → 3, no 6, cita 6',
      '3 x > 3 → 4, no 5, cita null',
      '4 return; → 5',
      '5 x = 1 → 6',
      '6 x = 2 → 7',
      '7 return; → 8',
      '8 x = 3 → 9',
    ]);
  });

  it('si la rama acaba en dos `return`, los que siguen se juntan en la condición que los reparte', () => {
    const cuerpo =
      'if (x) { if (x > 2) { if (x > 4) return; x = 1; } if (x > 3) return; else return; x = 1; } x = 3;';
    expect(instrucciones(cuerpo).slice(1, 7)).toEqual([
      '1 x → 2, no 10, cita null',
      '2 x > 2 → 3, no 6, cita 6',
      '3 x > 4 → 4, no 5, cita null',
      '4 return; → 5',
      '5 x = 1 → 6',
      '6 x > 3 → 7, no 8, cita null',
    ]);
  });

  it('no hay cita si los de un lado, o los de los dos, se van sin volver a cruzarse con nadie', () => {
    expect(instrucciones('for (;;) { if (x) return; }')).toEqual([
      '0 int x = a[0] → 1',
      '1 ; → 2, no 4, cita 4',
      '2 x → 3, no 1, cita null',
      '3 return; → 1',
    ]);
    expect(instrucciones('if (x) return; else return;')).toEqual([
      '0 int x = a[0] → 1',
      '1 x → 2, no 3, cita null',
      '2 return; → 4',
      '3 return; → 4',
    ]);
  });

  it('nadie espera en su `return` a quien sale por otro', () => {
    expect(instrucciones('if (x) { __syncthreads(); return; } return;')[1]).toBe('1 x → 2, no 4, cita null');
  });

  it('un kernel vacío no tiene instrucciones, y una barrera es una más', () => {
    expect(traducir({ cuerpo: [], parametros: [] })).toEqual([]);
    expect(instrucciones('__syncthreads();').at(-1)).toBe('1 __syncthreads(); → 2');
  });
});

describe('en qué bucles deja pasar un grupo a los demás', () => {
  /** El texto de las instrucciones desde las que se vuelve atrás cediendo el turno. */
  function ceden(cuerpo: string): string[] {
    const fuente = `__global__ void f(int *a, int n, volatile int *b) { int x = 0; ${cuerpo} }`;
    const analisis = analizar(fuente);
    if (!analisis.ok) throw new Error(analisis.error.mensaje);
    return traducir(analisis.kernel).flatMap(({ cede, lugar }) =>
      cede ? [fuente.slice(lugar.desde, lugar.hasta)] : [],
    );
  }

  it.each([
    ['un atómico suelto', 'while (x < 3) { atomicAdd(&a[0], 1); x++; }', ['x++']],
    [
      'lo que devuelve un atómico',
      'while (x < 3) { x += 1 + min(atomicAdd(&a[0], 1), 2); }',
      ['x += 1 + min(atomicAdd(&a[0], 1), 2)'],
    ],
    ['un atómico en la condición', 'while (atomicAdd(&a[0], 1) < 3) x++;', ['x++']],
    ['una lectura `volatile` en la condición', 'while (b[0] == 0) { }', ['b[0] == 0']],
    [
      'una lectura `volatile` metida en otra cuenta',
      'while (x < 3) { x += (n > 0 ? -a[b[x]] : 1); }',
      ['x += (n > 0 ? -a[b[x]] : 1)'],
    ],
    ['un `+=` en un vector `volatile`', 'while (x < 3) { x++; b[x] += 1; }', ['b[x] += 1']],
    [
      'un atómico después de un `continue`',
      'while (x < 9) { x++; if (x == n) continue; atomicAdd(&a[0], 1); }',
      ['continue;', 'atomicAdd(&a[0], 1)'],
    ],
    ['guardar en un vector `volatile`', 'while (x < 3) { b[x] = x; x++; }', ['x++']],
    [
      'un atómico en el bucle de dentro, solo ese',
      'while (x < 9) { while (n > x) { atomicAdd(&a[0], 1); x += 2; } x++; }',
      ['x += 2'],
    ],
    [
      'un atómico en el de fuera, solo ese',
      'while (x < 9) { while (n > x) { x += 2; } atomicAdd(&a[0], 1); x++; }',
      ['x++'],
    ],
  ])('con %s, sí', (_, cuerpo, donde) => {
    expect(ceden(cuerpo)).toEqual(donde);
  });

  it.each([
    ['una lectura corriente', 'while (a[0] == 0) { }'],
    [
      'un atómico antes o después del bucle',
      'atomicAdd(&a[0], 1); while (x < 3) { x++; } atomicAdd(&a[0], 1);',
    ],
    ['una lectura `volatile` fuera', 'x = b[0]; for (int k = 0; k < n; k++) { x += k; }'],
    [
      'un vector de la compartida aunque el de fuera sea `volatile`',
      '__shared__ int s[8]; while (x < 3) { x += 1 + s[x]; } x = b[0];',
    ],
  ])('con %s, no', (_, cuerpo) => {
    expect(ceden(cuerpo)).toEqual([]);
  });
});
