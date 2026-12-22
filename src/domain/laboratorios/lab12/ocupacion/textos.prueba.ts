/** Lo que se lee en la mesa de la ocupación, palabra por palabra. */
import { describe, expect, it } from 'vitest';
import { BLOQUE, CICLO, FINAL, cadenas, hacer, inicio, llano, tesela } from './_pruebas/historia.ts';
import { motorDeOcupacion as motor } from './motor.ts';
import type { AccionDeOcupacion } from './motor.ts';
import type { Programa } from './programa.ts';
import { cuantos, lista, narrar } from './textos.ts';
import type { SucesoDeOcupacion } from './textos.ts';
import type { Turno } from './turnos.ts';

const mandar = (bloques: number): AccionDeOcupacion => ({ tipo: 'mandar', bloques });
const registros = (n: number): AccionDeOcupacion => ({ tipo: 'registros', registros: n });
const poner = (programa: Programa): AccionDeOcupacion => ({ tipo: 'poner', programa });
/** Lo que se cuenta al dejar correr hasta el final después de cada cambio. */
const finales = (...acciones: readonly AccionDeOcupacion[]): readonly string[] =>
  hacer(inicio(tesela(4), 4), FINAL, ...acciones.flatMap((una) => [una, FINAL])).relato.filter((texto) =>
    texto.startsWith('Todos'),
  );

it('las listas y los plurales', () => {
  expect([[3], [3, 7], [0, 1, 2, 3]].map(lista)).toEqual(['3', '3 y 7', '0, 1, 2 y 3']);
  expect(lista([])).toBe('');
  expect([cuantos(1, 'warp', 'warps'), llano(cuantos(12_345, 'warp', 'warps'))]).toEqual([
    '1 warp',
    '12 345 warps',
  ]);
});

describe('al cambiar algo', () => {
  it('los registros dicen cuántos se dan, cuántos caben y cuántos cabían', () => {
    expect(
      hacer(inicio(cadenas(1), 12), registros(40), registros(41), registros(48), mandar(6), registros(255))
        .relato,
    ).toEqual([
      'Cada hilo usa 40 registros, y el warp se lleva 1280. En cada parte del SM hay sitio para 12 warps, así que caben 12 bloques: 48 warps. Caben los mismos que antes. Entran los 12 bloques que hay que hacer. [programa]',
      'Cada hilo usa 41 registros, que se dan como 48, y el warp se lleva 1536. En cada parte del SM hay sitio para 10 warps, así que caben 10 bloques: 40 warps. Antes cabían 48. De los 12 bloques que hay que hacer, 2 esperan fuera: 8 warps. [programa]',
      'Cada hilo usa 48 registros, y el warp se lleva 1536. En cada parte del SM hay sitio para 10 warps, así que caben 10 bloques: 40 warps. Caben los mismos que antes. De los 12 bloques que hay que hacer, 2 esperan fuera: 8 warps. [programa]',
      'El SM tiene que hacer 6 bloques de 4 warps. Entran los 6 bloques que hay que hacer. [sm]',
      'Cada hilo usa 255 registros, que se dan como 256, y el warp se lleva 8192. En cada parte del SM hay sitio para 2 warps, así que caben 2 bloques: 8 warps. Antes cabían 40. De los 6 bloques que hay que hacer, 4 esperan fuera: 16 warps. [programa]',
    ]);
  });

  it('un kernel dice qué hace cada hilo y cuánto gasta', () => {
    expect(
      hacer(inicio(cadenas(1), 1), poner(cadenas(8)), poner(tesela(6, 40)), poner(cadenas(1))).relato,
    ).toEqual([
      'Ahora el kernel es otro: 8 cadenas de cuentas. Cada hilo lleva 8 resultados a la vez, y en cada uno repite una multiplicación con suma sobre el anterior. Cada hilo usa 22 registros, que se dan como 24, y el warp se lleva 768. Con eso sobran registros, y entran los 48 warps que admite un SM. Entra el bloque que hay que hacer. [programa]',
      'Ahora el kernel es otro: tesela de 6 × 6, con 40 registros como mucho. Cada hilo guarda 36 resultados. En cada paso hace 36 cuentas con 12 números, y mientras tanto pide a la memoria los del paso siguiente. No le caben todos: en cada paso, 15 van a la memoria y vuelven. Cada hilo usa 40 registros, y el warp se lleva 1280. En cada parte del SM hay sitio para 12 warps, así que caben 12 bloques: 48 warps. Entra el bloque que hay que hacer. [programa]',
      'Ahora el kernel es otro: una cadena de cuentas. Cada hilo repite una multiplicación con suma sobre el resultado de la anterior. Cada hilo usa 12 registros, que se dan como 16, y el warp se lleva 512. Con eso sobran registros, y entran los 48 warps que admite un SM. Entra el bloque que hay que hacer. [programa]',
    ]);
    expect(hacer(inicio(cadenas(1), 3), poner(tesela(12))).relato[0]).toContain(
      'Cada hilo guarda 144 resultados. En cada paso hace 144 cuentas con 24 números, y mientras tanto pide a la memoria los del paso siguiente. Cada hilo usa 182 registros, que se dan como 184, y el warp se lleva 5888. En cada parte del SM hay sitio para 2 warps, así que caben 2 bloques: 8 warps. De los 3 bloques que hay que hacer, 1 espera fuera: 4 warps.',
    );
  });

  it('los bloques, uno, varios o los mismos', () => {
    expect(
      hacer(inicio(cadenas(1), 2), mandar(1), FINAL, mandar(1)).relato.filter((_, n) => n !== 1),
    ).toEqual([
      'El SM tiene que hacer 1 bloque de 4 warps. Entra el bloque que hay que hacer. [sm]',
      'Se le vuelven a mandar los mismos bloques, desde el principio. Entra el bloque que hay que hacer. [sm]',
    ]);
  });
});

describe('un ciclo', () => {
  const contar = (...turnos: readonly Turno[]): string => narrar({ tipo: 'ciclo', ciclo: 1, turnos }).texto;

  it('junta las partes que hacen lo mismo', () => {
    expect(hacer(inicio(cadenas(1), 1), CICLO, CICLO).relato).toEqual([
      'Las cuatro partes del SM lanzan una cuenta cada una, de los warps 0, 1, 2 y 3. [sm]',
      'Las cuatro partes del SM pierden el ciclo: a todos sus warps les falta el resultado de su cuenta anterior. [sm]',
    ]);
    expect(
      contar(
        { warp: 4, clase: 'cuenta' },
        { espera: 'cola' },
        { warp: 2, clase: 'cuenta' },
        { espera: 'cola' },
      ),
    ).toBe(
      'Las partes 0 y 2 lanzan una cuenta cada una, de los warps 4 y 2. Las partes 1 y 3 pierden el ciclo: la memoria no admite más peticiones.',
    );
  });

  it('cuenta cada clase de instrucción y cada espera', () => {
    expect(
      contar(
        { warp: 0, clase: 'cuenta' },
        { warp: 1, clase: 'lee' },
        { warp: 2, clase: 'recupera' },
        { warp: 3, clase: 'guarda' },
      ),
    ).toBe(
      'La parte 0 lanza una cuenta del warp 0. La parte 1 pide a la memoria un número para el warp 1. La parte 2 recupera de la memoria un resultado del warp 2. La parte 3 guarda en la memoria un resultado del warp 3.',
    );
    expect(contar({ espera: 'cuenta' }, { espera: 'lectura' }, { espera: 'cola' }, { espera: 'nadie' })).toBe(
      'La parte 0 pierde el ciclo: a todos sus warps les falta el resultado de su cuenta anterior. La parte 1 pierde el ciclo: a sus warps les falta un número que viene de la memoria. La parte 2 pierde el ciclo: la memoria no admite más peticiones. La parte 3 pierde el ciclo: no le queda ningún warp.',
    );
    const parejas = (['lee', 'recupera', 'guarda'] as const).map((clase) =>
      contar({ warp: 0, clase }, { warp: 1, clase }),
    );
    expect(parejas).toEqual([
      'Las partes 0 y 1 piden un número cada una a la memoria, para los warps 0 y 1.',
      'Las partes 0 y 1 recuperan un resultado cada una de la memoria, de los warps 0 y 1.',
      'Las partes 0 y 1 guardan un resultado cada una en la memoria, de los warps 0 y 1.',
    ]);
  });
});

describe('cuando acaba un bloque', () => {
  it('dice cuál, y quién entra en su sitio', () => {
    expect(hacer(inicio(cadenas(2), 5), BLOQUE).relato).toEqual([
      'En el ciclo 126 acaba el bloque 0 y deja libres sus registros. [sm]',
    ]);
    expect(hacer(inicio(tesela(8), 7), BLOQUE, BLOQUE).relato).toEqual([
      'En el ciclo 1556 acaba el bloque 0 y deja libres sus registros. En su sitio entra el bloque 5. Fuera queda 1. [sm]',
      'En el ciclo 2692 acaba el bloque 1 y deja libres sus registros. En su sitio entra el bloque 6. Ya no espera nadie fuera. [sm]',
    ]);
  });

  it('o cuáles, si son varios', () => {
    const suceso: SucesoDeOcupacion = { tipo: 'acaban', ciclo: 9, acaban: [0, 1], entran: [4, 5], fuera: 3 };
    expect(narrar(suceso).texto).toBe(
      'En el ciclo 9 acaban los bloques 0 y 1 y dejan libres sus registros. En su sitio entran los bloques 4 y 5. Fuera quedan 3.',
    );
  });

  it('un ciclo suelto cuenta las dos cosas', () => {
    const casi = hacer(inicio(cadenas(1), 5), ...Array.from({ length: 252 }, () => CICLO)).estado;
    expect(hacer(casi, CICLO).relato).toEqual([
      'Las cuatro partes del SM lanzan una cuenta cada una, de los warps 0, 1, 2 y 3. [sm]',
      'En el ciclo 253 acaba el bloque 0 y deja libres sus registros. [sm]',
    ]);
  });
});

describe('al final', () => {
  it('dice lo que ha tardado, lo que se ha perdido y se compara con lo anterior', () => {
    expect(finales(mandar(2), poner(tesela(8)), poner(tesela(8, 64)))).toEqual([
      'Todos los bloques han acabado en el ciclo 9256. Salen 1,00 cuentas por ciclo, de 4 posibles. Las cuatro partes han lanzado algo en el 37 % de sus ciclos. Los demás se han ido sobre todo en esperar sitio en la cola de la memoria. [sm, hechos]',
      'Todos los bloques han acabado en el ciclo 4648. Salen 0,99 cuentas por ciclo, de 4 posibles. Las cuatro partes han lanzado algo en el 37 % de sus ciclos. Los demás se han ido sobre todo en esperar sitio en la cola de la memoria. Hay 2 veces menos trabajo que antes, y tarda 2 veces menos. [sm, hechos]',
      'Todos los bloques han acabado en el ciclo 2470. Salen 1,87 cuentas por ciclo, de 4 posibles. Las cuatro partes han lanzado algo en el 58 % de sus ciclos. Los demás se han ido sobre todo en esperar sitio en la cola de la memoria. Es el mismo trabajo que antes, en 1,9 veces menos tiempo. [sm, hechos]',
      'Todos los bloques han acabado en el ciclo 20 848. Salen 0,22 cuentas por ciclo, de 4 posibles. Las cuatro partes han lanzado algo en el 12 % de sus ciclos. Los demás se han ido sobre todo en esperar sitio en la cola de la memoria. Es el mismo trabajo que antes, en 8,4 veces más tiempo. [sm, hechos]',
    ]);
  });

  it('no compara unas cadenas con una tesela, que hacen otras cuentas', () => {
    expect(
      finales(poner(cadenas(1)), mandar(1), mandar(1), mandar(3), mandar(2), mandar(4), mandar(5)).slice(1),
    ).toEqual([
      'Todos los bloques han acabado en el ciclo 256. Salen 4,00 cuentas por ciclo, de 4 posibles. Las cuatro partes han lanzado algo en el 100 % de sus ciclos. [sm, hechos]',
      'Todos los bloques han acabado en el ciclo 253. Salen 1,01 cuentas por ciclo, de 4 posibles. Las cuatro partes han lanzado algo en el 25 % de sus ciclos. Los demás se han ido sobre todo en esperar el resultado de una cuenta. Hay 4 veces menos trabajo que antes, y tarda lo mismo. [sm, hechos]',
      'Todos los bloques han acabado en el ciclo 253. Salen 1,01 cuentas por ciclo, de 4 posibles. Las cuatro partes han lanzado algo en el 25 % de sus ciclos. Los demás se han ido sobre todo en esperar el resultado de una cuenta. Es el mismo trabajo que antes, en el mismo tiempo. [sm, hechos]',
      'Todos los bloques han acabado en el ciclo 255. Salen 3,01 cuentas por ciclo, de 4 posibles. Las cuatro partes han lanzado algo en el 75 % de sus ciclos. Los demás se han ido sobre todo en esperar el resultado de una cuenta. Hay 3 veces más trabajo que antes, y tarda lo mismo. [sm, hechos]',
      'Todos los bloques han acabado en el ciclo 254. Salen 2,02 cuentas por ciclo, de 4 posibles. Las cuatro partes han lanzado algo en el 50 % de sus ciclos. Los demás se han ido sobre todo en esperar el resultado de una cuenta. Hay 1,5 veces menos trabajo que antes, y tarda lo mismo. [sm, hechos]',
      'Todos los bloques han acabado en el ciclo 256. Salen 4,00 cuentas por ciclo, de 4 posibles. Las cuatro partes han lanzado algo en el 100 % de sus ciclos. Hay 2 veces más trabajo que antes, y tarda lo mismo. [sm, hechos]',
      'Todos los bloques han acabado en el ciclo 509. Salen 2,51 cuentas por ciclo, de 4 posibles. Las cuatro partes han lanzado algo en el 63 % de sus ciclos. Los demás se han ido sobre todo en esperar el resultado de una cuenta. Hay 1,25 veces más trabajo que antes, y tarda 2 veces más. [sm, hechos]',
    ]);
  });

  it('nombra lo que más ha hecho esperar, sea lo que sea', () => {
    const { hechos } = hacer(inicio(cadenas(1), 1), FINAL).estado;
    const [lanzamiento] = hechos;
    if (lanzamiento === undefined) throw new Error('No ha acabado');
    const nada = { lanza: 90, lectura: 0, cuenta: 0, cola: 0, nadie: 0 };
    const con = (turnos: Partial<typeof nada>): string =>
      llano(
        narrar({
          tipo: 'final',
          antes: null,
          lanzamiento: { ...lanzamiento, turnos: { ...nada, ...turnos } },
        }).texto,
      );
    expect(con({ lectura: 10 })).toMatch(
      / en el 90 % de sus ciclos\. Los demás se han ido sobre todo en esperar números de la memoria\.$/u,
    );
    expect(con({ nadie: 10, cola: 9 })).toMatch(/en esperar a que acabaran las otras partes\.$/u);
    expect(con({ cuenta: 1 })).toMatch(/ en el 99 % de sus ciclos\.$/u);
  });
});

it('lo que se anuncia antes de cada acción', () => {
  const estado = inicio(cadenas(1), 2);
  const acciones = [
    poner(tesela(6, 40)),
    registros(20),
    mandar(2),
    mandar(1),
    mandar(3),
    CICLO,
    BLOQUE,
    FINAL,
  ];
  expect(acciones.map((accion) => motor.describir(accion, estado))).toEqual([
    'Pon otro kernel: tesela de 6 × 6, con 40 registros como mucho',
    'Haz que cada hilo use 20 registros en vez de 12',
    'Vuelve a mandarle los mismos bloques',
    'Mándale 1 bloque al SM',
    'Mándale 3 bloques al SM',
    'Deja pasar un ciclo',
    'Sigue hasta que acabe un bloque',
    'Sigue hasta que acaben todos los bloques',
  ]);
});
