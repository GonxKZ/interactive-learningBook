/** Lo que se ve al señalar cada pieza de la mesa de la ocupación. */
import { describe, expect, it } from 'vitest';
import { BLOQUE, CICLO, FINAL, cadenas, ficha, hacer, inicio, pieza, tesela } from './_pruebas/historia.ts';
import { motorDeOcupacion as motor } from './motor.ts';
import type { EstadoDeOcupacion } from './motor.ts';

const tras = (desde: EstadoDeOcupacion, ciclos: number): EstadoDeOcupacion =>
  hacer(desde, ...Array.from({ length: ciclos }, () => CICLO)).estado;
const partes = (estado: EstadoDeOcupacion, id: string): string => pieza(estado, id).partes.join(' ');
const explica = (estado: EstadoDeOcupacion, id: string): string => pieza(estado, id).explicacion;
const porque = (estado: EstadoDeOcupacion, id: string): readonly string[] =>
  pieza(estado, id).relaciones.map(({ explicacion }) => explicacion);

const cinco = inicio(cadenas(1), 5);
const grande = inicio(tesela(12), 4);
const derrama = inicio(tesela(6, 40), 2);

describe('antes de empezar', () => {
  it('las piezas de fuera', () => {
    expect(motor.piezas(cinco)).toEqual(['programa', 'sm', 'hechos']);
    expect(ficha(cinco, 'programa')).toBe(
      'suelta | El kernel | Una cadena de cuentas | Registros de cada hilo: 12; Registros de cada warp: 512; Resultados que guarda cada hilo: 1; Warps que caben en un SM: 48 | controla sm',
    );
    expect(explica(cinco, 'programa')).toBe(
      'Cada hilo repite una multiplicación con suma sobre el resultado de la anterior. Una cuenta es una multiplicación con suma, y la lanza un warp para sus 32 hilos a la vez.',
    );
    expect(porque(cinco, 'programa')).toEqual(['Sus registros deciden cuántos warps entran a la vez.']);
    expect(ficha(cinco, 'hechos')).toBe('suelta | Lo que han tardado | Nada ha acabado todavía |  | ');
  });

  it('el SM y sus partes', () => {
    expect(ficha(cinco, 'sm')).toBe(
      'suelta | Un SM | Ciclo 0, con 20 warps dentro | Bloques que tiene que hacer: 5; Cuentas lanzadas: 0 | ',
    );
    expect(partes(cinco, 'sm')).toBe('parte-0 parte-1 parte-2 parte-3 memoria fuera');
    expect(ficha(cinco, 'parte-1')).toBe(
      'sm | Parte 1 del SM | Todavía no ha lanzado nada | Registros ocupados: 2560 de 16 384 | ',
    );
    expect(partes(cinco, 'parte-1')).toBe('warp-1 warp-5 warp-9 warp-13 warp-17');
    expect(ficha(cinco, 'memoria')).toBe(
      'sm | La memoria compartida | No tiene nada pendiente | Peticiones atendidas: 0; Ocupada por los bloques: 5 KiB de 100 KiB | ',
    );
    expect(ficha(cinco, 'fuera')).toBe('sm | Los que esperan fuera | Nadie |  | ');
  });

  it('el del bloque que entró primero va antes, aunque todos estén listos', () => {
    expect(ficha(cinco, 'warp-0')).toBe(
      'parte-0 | Warp 0 | Está listo | Cuentas hechas: 0 de 64; Registros: 512 | ',
    );
    expect(ficha(cinco, 'warp-6')).toBe(
      'parte-2 | Warp 6 | Está listo, pero hay otro antes | Cuentas hechas: 0 de 64; Registros: 512 | espera warp-2',
    );
    expect(porque(cinco, 'warp-6')).toEqual([
      'También está listo, y su bloque entró antes. El planificador lo atiende primero.',
    ]);
    expect(explica(cinco, 'warp-6')).toBe(
      'Treinta y dos hilos del bloque 1. Mientras está dentro tiene sus registros reservados, los use o no.',
    );
    expect(partes(cinco, 'warp-6')).toBe('resultado-6-0');
    expect(partes(inicio(cadenas(4), 1), 'warp-2')).toBe(
      'resultado-2-0 resultado-2-1 resultado-2-2 resultado-2-3',
    );
  });

  it('una tesela: lo que gasta y quién se queda fuera', () => {
    expect(ficha(grande, 'programa')).toBe(
      'suelta | El kernel | Tesela de 12 × 12 | Registros de cada hilo: 182; Registros de cada warp: 5888; Resultados que guarda cada hilo: 144; Warps que caben en un SM: 8 | controla sm',
    );
    expect(ficha(grande, 'parte-0')).toContain('Registros ocupados: 11 776 de 16 384');
    expect(ficha(grande, 'fuera')).toBe('sm | Los que esperan fuera | 2 bloques |  | ');
    expect(ficha(grande, 'memoria')).toContain('Ocupada por los bloques: 10 KiB de 100 KiB');
    expect(partes(grande, 'warp-0')).toBe('resultados-0 numeros-0');
    expect(ficha(grande, 'resultados-0')).toBe('warp-0 | Los resultados del warp 0 | 144 listos |  | ');
    expect(ficha(grande, 'numeros-0')).toBe(
      'warp-0 | Los números que multiplica el warp 0 | Ninguno viene de camino |  | necesita memoria',
    );
    expect(porque(grande, 'numeros-0')).toEqual([
      'Un número tarda 24 ciclos en llegar desde que lo atiende.',
    ]);
  });
});

describe('en marcha', () => {
  it('un warp espera a su propio resultado', () => {
    const uno = tras(cinco, 1);
    expect(ficha(uno, 'sm')).toContain(
      'Ciclo 1, con 20 warps dentro | Bloques que tiene que hacer: 5; Cuentas lanzadas: 4',
    );
    expect(ficha(uno, 'parte-0')).toBe(
      'sm | Parte 0 del SM | Ha lanzado una instrucción del warp 0 | Registros ocupados: 2560 de 16 384; Ciclos en los que ha lanzado algo: 100 % | ',
    );
    expect(ficha(uno, 'warp-0')).toBe(
      'parte-0 | Warp 0 | Espera el resultado de su cuenta anterior | Cuentas hechas: 1 de 64; Registros: 512 | espera resultado-0-0',
    );
    expect(porque(uno, 'warp-0')).toEqual(['La próxima cuenta parte de ese resultado, y no está todavía.']);
    expect(ficha(uno, 'resultado-0-0')).toBe('warp-0 | Resultado 0 del warp 0 | Llega en 3 ciclos |  | ');
    expect(ficha(tras(cinco, 3), 'resultado-0-0')).toContain('Llega en 1 ciclo ');
    expect(ficha(tras(cinco, 4), 'resultado-0-0')).toContain('Listo');
    expect(ficha(uno, 'warp-4')).toContain('Está listo |');
    expect(ficha(uno, 'warp-8')).toContain('espera warp-4');
    expect(explica(uno, 'resultado-0-0')).toBe(
      'Está en un registro de cada hilo. La cuenta que lo escribe tarda 4 ciclos, y hasta entonces no se puede usar en la siguiente.',
    );
  });

  it('en unas cadenas espera a la que toca', () => {
    const suyo = tras(inicio(cadenas(2), 1), 3);
    expect(ficha(suyo, 'warp-1')).toContain('espera resultado-1-0');
    expect(ficha(suyo, 'parte-1')).toContain(
      'Ha perdido el último ciclo: a todos sus warps les falta el resultado de su cuenta anterior',
    );
    expect(ficha(suyo, 'parte-1')).toContain('Ciclos en los que ha lanzado algo: 67 %');
  });

  it('cuando un bloque acaba, sus warps dejan de existir', () => {
    const suyo = hacer(cinco, BLOQUE).estado;
    expect(ficha(suyo, 'sm')).toContain('Ciclo 253, con 16 warps dentro');
    expect(partes(suyo, 'parte-0')).toBe('warp-4 warp-8 warp-12 warp-16');
    for (const id of ['warp-0', 'resultado-0-0']) expect(motor.examinar(suyo, id)).toBeNull();
    expect(ficha(suyo, 'parte-0')).toContain('2048 de 16 384');
  });

  it('un warp que acaba espera a los otros tres de su bloque', () => {
    let suyo = inicio(tesela(12), 1);
    const acabado = (): number => suyo.sm.warps.findIndex(({ lanzadas }) => lanzadas === 672);
    while (acabado() < 0) suyo = hacer(suyo, CICLO).estado;
    expect(ficha(suyo, `warp-${String(acabado())}`)).toContain(
      'Ha acabado, y espera al resto de su bloque | Cuentas hechas: 576 de 576; Registros: 5888 | ',
    );
  });

  it('con la memoria llena, unos esperan sitio y otros un número', () => {
    const suyo = tras(grande, 30);
    expect(ficha(suyo, 'memoria')).toBe(
      'sm | La memoria compartida | Tiene trabajo para 24 ciclos | Peticiones atendidas: 27; Ocupada por los bloques: 10 KiB de 100 KiB | ',
    );
    expect(ficha(suyo, 'parte-0')).toContain(
      'Ha perdido el último ciclo: la memoria no admite más peticiones',
    );
    expect(ficha(suyo, 'numeros-0')).toContain('6 vienen de camino');
    const solo = tras(inicio(tesela(4), 1), 40);
    const esperas = [0, 1, 2, 3].map((n) => ficha(solo, `warp-${String(n)}`));
    expect(
      esperas.some((una) => una.includes('Espera un número de la memoria') && una.endsWith('espera memoria')),
    ).toBe(true);
    expect(porque(tras(derrama, 13), 'warp-0')).toEqual([
      'Lo que necesita para seguir se lo tiene que dar ella.',
    ]);
    expect(ficha(tras(derrama, 13), 'warp-0')).toContain('Espera a que la memoria admita su petición');
  });

  it('los resultados que no caben van y vienen', () => {
    expect(ficha(tras(derrama, 90), 'resultados-0')).toBe(
      'warp-0 | Los resultados del warp 0 | 33 listos y 3 de camino | No caben en los registros: 15 | ',
    );
    expect(explica(derrama, 'resultados-0')).toBe(
      'No todos caben en los registros. Los que faltan están en la memoria de la tarjeta: en cada paso se traen, se les suma lo que toca y se vuelven a guardar.',
    );
    expect(explica(grande, 'resultados-0')).toBe(
      'Los guarda cada hilo en sus registros, y a cada uno le suma algo en cada paso.',
    );
  });

  it('las cuentas hechas son las que se han lanzado, en cualquier momento', () => {
    for (const de of [derrama, grande, inicio(tesela(4), 3), inicio(cadenas(8), 3)]) {
      let suyo = de;
      for (const saltos of [5, 211, 97, 400, 3, 1, 1, 1, 1, 60]) {
        suyo = tras(suyo, saltos);
        const { warps, lanzadas, acaban } = suyo.sm;
        const cada = warps.map((_, n) => {
          const cifras = motor.examinar(suyo, `warp-${String(n)}`)?.cifras?.[0]?.valor;
          const todas = acaban[Math.floor(n / 4)] === null ? 0 : de.programa.nombre === 'tesela' ? 576 : 64;
          return cifras === undefined ? todas : Number(cifras.split(' ')[0]);
        });
        expect(cada.reduce((suma, una) => suma + una, 0)).toBe(lanzadas.cuenta);
      }
    }
  });
});

describe('al final', () => {
  it('queda un renglón por lanzamiento', () => {
    const { estado } = hacer(
      cinco,
      FINAL,
      { tipo: 'mandar', bloques: 12 },
      { tipo: 'registros', registros: 200 },
      FINAL,
    );
    expect(ficha(estado, 'hechos')).toContain('2 lanzamientos');
    expect(partes(estado, 'hechos')).toBe('hecho-0-cadenas-1-12-5 hecho-1-cadenas-1-200-12');
    expect(ficha(estado, 'hecho-0-cadenas-1-12-5')).toBe(
      'hechos | Una cadena de cuentas | 509 ciclos | Registros de cada hilo: 12; Warps a la vez: 20; Cuentas por ciclo: 2,51 | ',
    );
    expect(explica(estado, 'hecho-0-cadenas-1-12-5')).toBe(
      '5 bloques de 4 warps, desde que salió el primero hasta que acabó el último.',
    );
    expect(ficha(estado, 'hecho-1-cadenas-1-200-12')).toContain(
      'Registros de cada hilo: 200; Warps a la vez: 8;',
    );
    expect(ficha(estado, 'sm')).toContain('con 0 warps dentro');
    expect(ficha(estado, 'memoria')).toContain('Ocupada por los bloques: 0 B de 100 KiB');
  });
});

it('lo que no es una pieza no se puede examinar', () => {
  for (const id of [
    'parte-4',
    'parte-x',
    'parte-0-1',
    'warp-0-0',
    'warp-',
    'warp-20',
    'warp-01',
    'resultado-0-1',
    'resultado-0',
    'resultados-0',
    'numeros-0',
    'hecho-0',
    'nada',
    '',
  ]) {
    expect(motor.examinar(cinco, id)).toBeNull();
  }
  for (const id of ['resultado-0-0', 'resultados-8', 'numeros-8', 'warp-8'])
    expect(motor.examinar(grande, id)).toBeNull();
});
