import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { mesaDeBuscar } from './instrumento.ts';
import { funcionDeFallo, idDeLetra, idDePatron, motor, saltoDe, sinMirar, total } from './motor.ts';
import type { Carril, Configuracion, Estado, Manera } from './motor.ts';

const UNA_C: Configuracion = { texto: 'abacabacabab', patron: 'abacabab', conHorspool: false };
const AES: Configuracion = { texto: 'aaaaaaaaaaaa', patron: 'aaab', conHorspool: false };
const BARCO: Configuracion = { texto: 'un barco de vela', patron: 'vela', conHorspool: true };
const DELANTE: Configuracion = { texto: 'aaaaaaaaaaaa', patron: 'baaa', conHorspool: true };

function tras(configuracion: Configuracion, pasos = Infinity): Estado {
  let estado = motor.iniciar(configuracion);
  for (let i = 0; i < pasos && motor.siguiente(estado) !== null; i += 1)
    ({ estado } = motor.reducir(estado, { tipo: 'mirar' }));
  return estado;
}

function de({ carriles }: Estado, manera: Manera): Carril {
  const suyo = carriles.find((carril) => carril.manera === manera);
  if (suyo === undefined) throw new Error(`No está «${manera}»`);
  return suyo;
}

const cuentas = (estado: Estado): readonly number[] => estado.carriles.map(total);

describe('las tablas', () => {
  it('la de KMP es la que imprime el programa del capítulo', () => {
    expect(funcionDeFallo('abacabab')).toEqual([-1, 0, 0, 1, 0, 1, 2, 3, 2]);
    expect(funcionDeFallo('aaab')).toEqual([-1, 0, 1, 2, 0]);
  });

  it('la de Horspool no cuenta la última letra, y las que no salen valen lo que mide el patrón', () => {
    expect(saltoDe('servicios', 'h')).toBe(9);
    expect(saltoDe('servicios', 'v')).toBe(5);
    expect(saltoDe('servicios', 's')).toBe(8);
    expect(saltoDe('baaa', 'a')).toBe(1);
  });
});

describe('casan siete y llega una c', () => {
  it('KMP conserva tres letras y con la misma c llega a cuatro', () => {
    expect(de(tras(UNA_C, 8), 'kmp')).toMatchObject({
      sitio: 0,
      casan: 7,
      ultima: { letra: 7, casa: false },
    });
    expect(de(tras(UNA_C, 9), 'kmp')).toMatchObject({
      sitio: 4,
      casan: 4,
      sabidas: 3,
      ultima: { letra: 7, casilla: 3, casa: true },
    });
  });

  it('la ingenua avanza uno y empieza otra vez', () => {
    expect(de(tras(UNA_C, 9), 'ingenua')).toMatchObject({
      sitio: 1,
      casan: 0,
      sabidas: 0,
      ultima: { letra: 1, casilla: 0, casa: false },
    });
  });

  it('las dos lo encuentran en el mismo sitio, con 20 y 13 miradas', () => {
    const final = tras(UNA_C);
    expect(cuentas(final)).toEqual([20, 13]);
    expect(final.carriles.map(({ sitio, fin }) => [sitio, fin])).toEqual([
      [4, 'encontrado'],
      [4, 'encontrado'],
    ]);
    expect(de(final, 'kmp').miradas).toEqual([1, 1, 1, 1, 1, 1, 1, 2, 1, 1, 1, 1]);
    expect(de(final, 'ingenua').miradas).toEqual([1, 2, 2, 3, 2, 2, 2, 2, 1, 1, 1, 1]);
  });
});

describe('los casos malos', () => {
  it('con todo aes la ingenua mira cuatro por sitio, y KMP dos por letra', () => {
    const final = tras(AES);
    expect(cuentas(final)).toEqual([36, 20]);
    expect(Math.max(...de(final, 'kmp').miradas)).toBe(2);
    expect(final.carriles.every(({ fin }) => fin === 'no-esta')).toBe(true);
  });

  it('con la b delante es Horspool quien mira cuatro por sitio', () => {
    expect(cuentas(tras(DELANTE))).toEqual([9, 9, 36]);
  });

  it('KMP puede mirar la misma letra cinco veces, si antes han casado cuatro', () => {
    expect(de(tras({ texto: 'aaaacaaaa', patron: 'aaaab', conHorspool: false }), 'kmp').miradas[4]).toBe(5);
  });
});

describe('Horspool', () => {
  it('salta de cuatro en cuatro hasta «vela» y mira siete letras', () => {
    const final = tras(BARCO);
    expect(cuentas(final)).toEqual([16, 16, 7]);
    expect(sinMirar(de(final, 'horspool'))).toBe(9);
    expect(de(tras(BARCO, 2), 'horspool')).toMatchObject({
      sitio: 4,
      ultima: { letra: 7, casilla: 3, casa: false },
    });
  });

  it('con un patrón de una letra avanza de uno en uno', () => {
    expect(de(tras({ texto: 'abc', patron: 'c', conHorspool: true }), 'horspool')).toMatchObject({
      sitio: 2,
      fin: 'encontrado',
      miradas: [1, 1, 1],
    });
  });
});

describe('lo que se cuenta', () => {
  const pieza = (estado: Estado, id: string) => motor.examinar(estado, id);

  it('de cada manera, las miradas, cómo sigue y lo que no ha mirado', () => {
    expect(pieza(tras(UNA_C, 1), 'kmp')).toMatchObject({ nombre: 'KMP', valor: '1 mirada' });
    expect(pieza(tras(UNA_C), 'ingenua')).toMatchObject({ nombre: 'La ingenua', valor: '20 miradas' });
    expect(pieza(tras(BARCO), 'horspool')?.cifras).toMatchObject([
      { nombre: 'Letras del texto que no ha mirado', valor: '9 de 16' },
      { nombre: 'La más mirada', valor: '1 vez' },
    ]);
    expect(pieza(tras(BARCO, 1), 'horspool')?.cifras?.[0]).toMatchObject({
      nombre: 'Letras del texto que no ha mirado todavía',
      valor: '15 de 16',
    });
    expect(pieza(tras(UNA_C), 'horspool')).toBeNull();
    expect(pieza(tras(UNA_C), 'kmp/nada')).toBeNull();
    expect(pieza(tras(UNA_C), 'kmp')?.partes).toHaveLength(13);
  });

  it('de una letra, cuántas veces', () => {
    expect(pieza(tras(UNA_C, 9), idDeLetra('kmp', 7))).toMatchObject({
      nombre: 'Letra 8 del texto, «c»',
      valor: 'mirada 2 veces',
      explicacion: 'La ha mirado 2 veces, una por cada vez que el patrón se ha comparado con ella.',
    });
    expect(pieza(tras(UNA_C, 9), idDeLetra('kmp', 0))).toMatchObject({
      valor: 'mirada 1 vez',
      explicacion: 'La ha mirado una vez.',
    });
    expect(pieza(tras(UNA_C, 9), idDeLetra('kmp', 11))).toMatchObject({
      valor: 'sin mirar',
      explicacion: 'Todavía no la ha mirado.',
    });
    expect(pieza(tras(BARCO), idDeLetra('horspool', 2))).toMatchObject({
      nombre: 'Letra 3 del texto, un espacio',
      explicacion: 'Ha acabado sin mirarla.',
    });
  });

  it.each<[string, Configuracion, number, Manera, string]>([
    ['al empezar', UNA_C, 0, 'kmp', 'Está al principio del texto y todavía no se ha comparado nada.'],
    ['si casa', UNA_C, 3, 'kmp', 'Casan 3, contando desde el principio.'],
    ['si casa por el final', BARCO, 5, 'horspool', 'Casan 2, contando desde el final.'],
    [
      'si falla y se salva algo',
      UNA_C,
      8,
      'kmp',
      'Esperaba una «b». Ahora avanzará 4 sitios, y 3 letras seguirán valiendo.',
    ],
    ['si falla la ingenua', UNA_C, 8, 'ingenua', 'Esperaba una «b». Ahora avanzará un sitio.'],
    [
      'si la tabla ahorra letras',
      UNA_C,
      9,
      'kmp',
      'Casan 4. Las 3 primeras no se han mirado en este sitio, porque la tabla ya decía que valían.',
    ],
    ['si ya está', UNA_C, 99, 'kmp', 'Casan todas. Está aquí.'],
    ['si no está', AES, 99, 'kmp', 'Esperaba una «b». Más a la derecha ya no cabe, así que no está.'],
    [
      'si se salva una',
      { texto: 'abacxabac', patron: 'abab', conHorspool: false },
      4,
      'kmp',
      'Esperaba una «b». Ahora avanzará 2 sitios, y una letra seguirá valiendo.',
    ],
    [
      'si no se salva ninguna',
      { texto: 'aabaabaa', patron: 'aabb', conHorspool: false },
      4,
      'kmp',
      'Esperaba una «b». Ahora avanzará 3 sitios.',
    ],
  ])('del patrón, %s', (_, configuracion, pasos, manera, dice) => {
    expect(pieza(tras(configuracion, pasos), idDePatron(manera))?.explicacion).toBe(dice);
  });

  it('del patrón, sobre qué letra está', () => {
    expect(pieza(tras(UNA_C, 9), idDePatron('kmp'))).toMatchObject({
      nombre: 'El patrón de KMP',
      valor: 'en la letra 5, casan 4',
    });
    expect(pieza(tras(UNA_C, 9), idDePatron('ingenua'))?.nombre).toBe('El patrón de la ingenua');
  });

  it('de cada paso, qué ha visto cada una y cuánto ha avanzado', () => {
    const narrar = (configuracion: Configuracion, pasos: number): readonly string[] =>
      motor
        .reducir(tras(configuracion, pasos), { tipo: 'mirar' })
        .sucesos.map((suceso) => motor.narrar(suceso).texto);
    expect(narrar(UNA_C, 0)).toEqual(['La ingenua ve que casa la «a».', 'KMP ve que casa la «a».']);
    expect(narrar(UNA_C, 7)).toEqual([
      'La ingenua ve una «c» donde esperaba una «b».',
      'KMP ve una «c» donde esperaba una «b».',
    ]);
    expect(narrar(UNA_C, 8)).toEqual([
      'La ingenua avanza un sitio y ve una «b» donde esperaba una «a».',
      'KMP avanza 4 sitios y ve que casa la «c».',
    ]);
    expect(narrar(UNA_C, 19)).toEqual(['La ingenua ve que casa la «b». Lo ha encontrado.']);
    expect(narrar(BARCO, 2)[2]).toBe('Horspool avanza 4 sitios y ve un espacio donde esperaba una «a».');
    expect(narrar(AES, 35)).toEqual([
      'La ingenua ve una «a» donde esperaba una «b». Ya no cabe más a la derecha, y acaba.',
    ]);
    expect(narrar({ texto: 'a b', patron: ' b', conHorspool: false }, 1)[1]).toBe(
      'KMP avanza un sitio y ve que casa el espacio.',
    );
    expect(narrar(UNA_C, 99)).toEqual(['Ya han acabado todas.']);
  });

  it('en cada paso solo se citan las piezas de quien ha mirado', () => {
    const [suceso] = motor.reducir(tras(UNA_C, 19), { tipo: 'mirar' }).sucesos;
    expect(suceso === undefined ? [] : motor.narrar(suceso).piezas).toEqual([
      'ingenua',
      'ingenua/letra-11',
      'ingenua/patron',
    ]);
  });
});

describe('las preguntas', () => {
  it.each([
    ['una-c-de-mas', 'Ninguna', 'en total son 13. La ingenua mira más de una vez 7 de las 12, y son 20.'],
    ['todo-aes', 'Dos', 'KMP acaba con 20 miradas, y la ingenua, con 36.'],
    ['empezar-por-el-final', '7', 'Las otras dos miran 16.'],
  ])('%s: %s', (id, esperada, dice) => {
    const escena = mesaDeBuscar.escenarios.find((escenario) => escenario.id === id);
    const respuesta = escena === undefined ? null : responderEscena(motor, escena);
    if (respuesta?.clase !== 'respondida') throw new Error(`«${id}» no tiene respuesta`);
    expect(escena?.prediccion?.opciones[respuesta.opcion]).toBe(esperada);
    expect(respuesta.explicacion).toContain(dice);
  });
});
