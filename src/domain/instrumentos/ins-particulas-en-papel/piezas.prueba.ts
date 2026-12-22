import { describe, expect, it } from 'vitest';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { cajaDelCapitulo } from './caja.ts';
import type { Accion, Configuracion, Estado } from './estado.ts';
import { motor } from './motor.ts';

const PASO: Accion = { tipo: 'paso' };
const PROBAR: Accion = { tipo: 'probar' };

function tras(
  accion: Accion,
  veces: number,
  { caja = cajaDelCapitulo, rebote = true, conjetura = null }: Partial<Configuracion> = {},
): Estado {
  return Array.from({ length: veces }, () => accion).reduce(
    (estado, una) => motor.reducir(estado, una).estado,
    motor.iniciar({ caja, rebote, conjetura }),
  );
}

/** La caja del capítulo con las cuatro partículas en otras casillas. */
const enLasCasillas = (...casillas: readonly number[]): Configuracion['caja'] => ({
  ...cajaDelCapitulo,
  particulas: cajaDelCapitulo.particulas.map((una, i) => ({ ...una, x: casillas[i] ?? una.x })),
});

function pieza(estado: Estado, id: string): PiezaViva {
  const hallada = motor.examinar(estado, id);
  if (hallada === null) throw new Error(`no hay ninguna pieza ${id}`);
  return hallada;
}
const dice = (estado: Estado, id: string): string => pieza(estado, id).explicacion;
const alEmpezar = tras(PASO, 0);

describe('la caja y sus casillas', () => {
  it('la caja dice cuántas casillas tiene y cómo se numeran', () => {
    expect(dice(alEmpezar, 'caja')).toMatch(/^Una fila de 10 casillas, de la 0 a la 9, /u);
    expect(pieza(alEmpezar, 'caja').partes).toHaveLength(10);
  });

  it.each([
    [0, 'Es una casilla par. A su izquierda está la pared. Ahora está A.'],
    [3, 'Es una casilla impar. Ahora está B.'],
    [4, 'Es una casilla par. Ahora no hay nadie.'],
    [9, 'Es una casilla impar. A su derecha está la pared. Ahora está D.'],
  ])('la casilla %i cuenta si es par, qué pared tiene al lado y quién está', (casilla, texto) => {
    expect(dice(alEmpezar, `casilla-${casilla}`)).toBe(texto);
  });

  it('si hay dos, dice que caben', () => {
    expect(dice(tras(PASO, 1), 'casilla-8')).toBe(
      'Es una casilla par. Ahora están C y D a la vez. No se estorban, así que caben.',
    );
  });
});

describe('una partícula', () => {
  it('recuerda de dónde salió y dice con quién está', () => {
    expect(dice(tras(PASO, 1), 'particula-b')).toBe(
      'En t = 0 salió de la casilla 3 hacia la izquierda. Avanza una casilla en cada paso.',
    );
    expect(dice(tras(PASO, 1), 'particula-c')).toBe(
      'En t = 0 salió de la casilla 7 hacia la derecha. Avanza una casilla en cada paso. Ahora comparte casilla con D.',
    );
  });

  it('si se ha salido, dice que nadie la va a devolver', () => {
    expect(dice(tras(PASO, 3, { rebote: false }), 'particula-c')).toMatch(
      /Se ha salido de la caja, y sin pared que la devuelva seguirá alejándose\.$/u,
    );
  });

  it('su posición cuenta la vuelta en la pared antes de darla y después', () => {
    expect(dice(tras(PASO, 2), 'particula-c/x')).toBe(
      'Estaba en la 8 con velocidad +1, y 8 + 1 = 9. En el paso siguiente 9 + 1 = 10 cae fuera, así que irá a la 8.',
    );
    expect(dice(tras(PASO, 3), 'particula-c/x')).toBe(
      'Estaba en la 9, pegada a la pared, y 9 + 1 = 10 caía fuera. Se movió una hacia el otro lado. En el paso siguiente le tocará 8 − 1 = 7.',
    );
    expect(dice(tras(PASO, 3), 'particula-b/x')).toMatch(
      /En el paso siguiente 0 − 1 = −1 cae fuera, así que irá a la 1\.$/u,
    );
  });

  it('sin rebote irá a una casilla que no existe, y su velocidad no cambiará', () => {
    const pegada = tras(PASO, 2, { rebote: false });
    expect(dice(pegada, 'particula-c/x')).toMatch(/En el paso siguiente le tocará 9 \+ 1 = 10\.$/u);
    expect(dice(pegada, 'particula-c/v')).toBe('Va hacia la derecha y sin rebote no cambiará nunca.');
  });
});

describe('la nota y la hoja', () => {
  it('la nota dice cuántos números hacen falta', () => {
    expect(dice(alEmpezar, 'nota')).toContain('Con estos 8 números y la regla');
    expect(pieza(alEmpezar, 'nota').termino).toBe('estado');
  });

  it('la hoja cuenta sus filas', () => {
    expect(pieza(alEmpezar, 'hoja').valor).toBe('1 fila');
    expect(pieza(tras(PASO, 2), 'hoja').valor).toBe('3 filas');
  });

  it('una fila dice dónde está cada una', () => {
    expect(dice(alEmpezar, 'hoja/t-0')).toBe('Están A en la 0, B en la 3, C en la 7 y D en la 9.');
  });

  it.each([
    [
      [0, 3, 8, 8],
      'Están A en la 0, B en la 3, C en la 8 y D en la 8. Hay 3 letras para 4 partículas, porque comparten casilla C y D.',
    ],
    [
      [2, 2, 5, 5],
      'Están A en la 2, B en la 2, C en la 5 y D en la 5. Hay 2 letras para 4 partículas, porque comparten casilla A y B, y también C y D.',
    ],
    [
      [4, 4, 4, 4],
      'Están A en la 4, B en la 4, C en la 4 y D en la 4. Hay 1 letra para 4 partículas, porque comparten casilla A, B, C y D.',
    ],
  ])('con las cuatro en %j explica por qué faltan letras', (casillas, texto) => {
    expect(dice(tras(PASO, 0, { caja: enLasCasillas(...casillas) }), 'hoja/t-0')).toBe(texto);
  });
});

describe('la frase puesta a prueba', () => {
  const PARTES = ['frase/empezar', 'frase/conservar', 'frase/bastar'];

  it('explica sus tres pruebas y cuántos estados se miran', () => {
    const frase = pieza(tras(PROBAR, 0, { conjetura: 'bandos' }), 'frase');
    expect(frase).toMatchObject({ termino: 'invariante', partes: PARTES });
    expect(frase.explicacion).toContain('con los 160\u202f000 estados que puede tener la caja');
  });

  it.each([
    ['bandos', ['sí', 'sí', 'sí']],
    ['a-sola', ['sí', 'no', 'sí']],
    ['suma-impar', ['sí', 'sí', 'no']],
  ] as const)('%s enseña lo que ha dado cada una', (conjetura, valores) => {
    const acabada = tras(PROBAR, 3, { conjetura });
    expect(PARTES.map((id) => pieza(acabada, id).valor)).toEqual(valores);
  });

  it('las que faltan por hacer no adelantan el resultado', () => {
    const aMedias = tras(PROBAR, 1, { conjetura: 'a-sola' });
    expect(PARTES.map((id) => pieza(aMedias, id).valor)).toEqual(['sí', 'sin probar', 'sin probar']);
  });
});

it.each([
  [alEmpezar, 'particula-a', ['regla']],
  [alEmpezar, 'particula-a/v', ['particula-a/x']],
  [alEmpezar, 'nota', ['particula-a', 'particula-b', 'particula-c', 'particula-d']],
  [alEmpezar, 'hoja', ['caja']],
  [alEmpezar, 'regla', ['particula-a/v', 'particula-b/v', 'particula-c/v', 'particula-d/v']],
  [
    tras(PASO, 0, { rebote: false }),
    'regla',
    ['particula-a/x', 'particula-b/x', 'particula-c/x', 'particula-d/x'],
  ],
  [tras(PASO, 0, { conjetura: 'bandos' }), 'frase', ['caja']],
])('%#. cada cosa lleva a las que tienen que ver con ella y dice por qué', (estado, id, hacia) => {
  const { relaciones } = pieza(estado, id);
  expect(relaciones.map((una) => una.hacia)).toEqual(hacia);
  for (const { explicacion } of relaciones) expect(explicacion).toMatch(/^\p{Lu}.+\.$/u);
});

describe('lo que no existe no se puede señalar', () => {
  it.each([
    'casilla-12',
    'otra-casilla-1',
    'hoja/t-0/x',
    'otra-hoja/t-0',
    'particula-a/z',
    'particula-z',
    'frase/empezar',
  ])('%s', (id) => {
    expect(motor.examinar(alEmpezar, id)).toBeNull();
  });

  it('en una caja de seis casillas la última es la 5', () => {
    const pequena = tras(PASO, 0, { caja: { ...cajaDelCapitulo, ancho: 6 } });
    expect(dice(pequena, 'casilla-5')).toContain('A su derecha está la pared.');
    expect(motor.examinar(pequena, 'casilla-6')).toBeNull();
  });

  it('mientras se prueba una frase no hay ni nota ni hoja', () => {
    const conFrase = tras(PASO, 0, { conjetura: 'bandos' });
    for (const id of ['nota', 'hoja', 'hoja/t-0', 'frase/otra']) {
      expect(motor.examinar(conFrase, id)).toBeNull();
    }
  });
});
