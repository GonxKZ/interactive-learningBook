import { describe, expect, it } from 'vitest';
import { esVersion, VERSIONES } from '#dominio/particulas/versiones.ts';
import { Sesion, type OpcionesDeSesion, type Seguida } from './sesion.ts';
import {
  anuncioDe,
  bytesDe,
  corto,
  filasDeEmpujes,
  hiloQueLaCalcula,
  LO_MAS_LARGO,
  relatoDeLaHuella,
  relatoDeLaMemoria,
  relatoDelContagio,
  relatoDelEmpuje,
  relatoDelRechazo,
  relatoDelTrozo,
} from './textos.ts';

const abrir = (opciones: Partial<OpcionesDeSesion> = {}): Sesion =>
  new Sesion({ version: 'P1', cuantas: 64, semilla: 2026, pasos: 1, seguida: 37, ...opciones });

function examen(sesion: Sesion): Seguida {
  const visto = sesion.examinar();
  if (visto === null) throw new Error('no se sigue a ninguna');
  return visto;
}

describe('los números', () => {
  it.each([
    [0, '0'],
    [-0.25, '−0,25'],
    [3.14159, '3,142'],
    [0.00001234, '1,2\u00A0·\u00A010⁻⁵'],
    [-2.5e10, '−2,5\u00A0·\u00A010¹⁰'],
  ])('%d se escribe %s', (valor, texto) => {
    expect(corto(valor)).toBe(texto);
  });

  it('las cifras largas van como en el resto del libro: cuatro juntas y, desde cinco, con espacio fino', () => {
    expect(corto(8192.4)).toBe('8192');
    expect(corto(-12_345)).toBe('−12\u202F350');
  });
});

describe('quién la empuja', () => {
  it('escribe primero la que más empuja', () => {
    const sesion = abrir();
    const filas = filasDeEmpujes(examen(sesion));
    expect(filas.map(({ id }) => id)).toEqual([59, 62, 4, 60, 31]);
    expect(filas[0]?.texto).toBe('está a 0,5626 y empuja con 16,82');
    expect(relatoDelEmpuje(examen(sesion))).toBe(
      'La empujan 5, cada una hacia su lado, y entre todas queda un empuje de 30,53. También tira de ella la gravedad, con 1 hacia abajo. En el próximo paso su velocidad pasa de (−0,23; 0,2232) a (−0,3229; 0,4351).',
    );
  });

  it('sola en la caja, solo queda la gravedad', () => {
    const sola = abrir({ cuantas: 1, seguida: 0 });
    expect(relatoDelEmpuje(examen(sola))).toMatch(
      /^No tiene a nadie al lado\. Solo tira de ella la gravedad/u,
    );
    expect(filasDeEmpujes(examen(sola))).toEqual([]);
  });

  it('con otras cerca pero ninguna a menos de 1, dice a cuánto está la más cercana', () => {
    // Con cuatro, la caja mide 1 de lado: para estar a más de 1 hay que ponerse en una esquina.
    const relatos: string[] = [];
    for (let semilla = 0; semilla < 400; semilla += 1) {
      const sesion = abrir({ cuantas: 4, seguida: 0, pasos: 0, semilla });
      sesion.coger(0, 0);
      const visto = examen(sesion);
      const { vecinas } = visto.vecindario;
      if (vecinas.every(({ empuje }) => empuje === null)) relatos.push(relatoDelEmpuje(visto));
    }
    expect(relatos.length).toBeGreaterThan(0);
    for (const relato of relatos) {
      const [, cuanto = ''] =
        /^Nadie la empuja: de las que mira, la más cercana está a ([\d,]+), y solo se empujan/u.exec(
          relato,
        ) ?? [];
      expect(Number(cuanto.replace(',', '.'))).toBeGreaterThanOrEqual(1);
    }
  });

  it('a la que está en su mismo punto no la cuenta entre las que empujan, y explica por qué', () => {
    const sesion = abrir({ cuantas: 4, seguida: 0, pasos: 0 });
    const otra = examen(sesion).vecindario.vecinas.find(({ id }) => id !== 0);
    if (otra === undefined) throw new Error('la 0 no tiene a nadie');
    sesion.coger(otra.x, otra.y);
    sesion.soltar(0, 0);
    const visto = examen(sesion);
    const filas = filasDeEmpujes(visto);
    const quietas = filas.filter(({ texto }) => texto.startsWith('está justo en el mismo punto'));
    expect(quietas.map(({ id }) => id)).toEqual([otra.id]);
    expect(relatoDelEmpuje(visto)).toContain(`La empujan ${filas.length - 1},`);
    expect(anuncioDe(visto, 0)).toContain(`La empujan ${filas.length - 1}.`);
  });

  it('con una sola al lado y en su mismo punto, nadie la empuja', () => {
    const sesion = abrir({ cuantas: 2, seguida: 0, pasos: 0 });
    const otra = examen(sesion).vecindario.vecinas.find(({ id }) => id !== 0);
    if (otra === undefined) throw new Error('la 0 no tiene a nadie');
    sesion.coger(otra.x, otra.y);
    expect(relatoDelEmpuje(examen(sesion))).toMatch(
      /^Nadie la empuja: la única que tiene cerca está en su mismo punto, y sin una dirección no hay empuje\. Tira/u,
    );
  });

  it('dice cuándo va a dar contra la pared', () => {
    const sola = abrir({ cuantas: 1, seguida: 0, pasos: 0 });
    while (!examen(sola).choca) sola.avanzar();
    expect(relatoDelEmpuje(examen(sola))).toMatch(/, porque da contra la pared\.$/u);
  });
});

describe('qué se lee de la memoria', () => {
  it('cuenta líneas, bytes traídos y bytes usados', () => {
    expect(relatoDeLaMemoria(abrir(), examen(abrir()))).toBe(
      'Ocupa el sitio 56. Para saber quién la empuja hay que leer la posición de 24 partículas, la suya incluida. Están en 24 líneas de 64 bytes: se traen 1536 bytes y se usan 192. Sus 64 bytes están partidos entre dos líneas, y al cambiarla de sitio hacen falta las dos.',
    );
  });

  it('si el array empieza en una línea, la struct de P1 cabe en ella, y la de P2 depende del sitio', () => {
    const relato = (sesion: Sesion): string => relatoDeLaMemoria(sesion, examen(sesion));
    expect(relato(abrir({ principio: 0 }))).toMatch(/Sus 64 bytes caben en una línea\.$/u);
    const enP2 = Array.from({ length: 64 }, (_, id) => relato(abrir({ version: 'P2', seguida: id })));
    // De cada dieciséis structs de 20 bytes, la línea se acaba en mitad de cuatro.
    expect(enP2.filter((texto) => texto.includes('Sus 20 bytes están partidos'))).toHaveLength(16);
    expect(enP2.filter((texto) => texto.includes('Sus 20 bytes caben'))).toHaveLength(48);
    expect(relato(abrir({ version: 'P3' }))).not.toMatch(/Sus \d+ bytes/u);
    expect(relato(abrir({ version: 'P1p' }))).not.toMatch(/Sus \d+ bytes/u);
  });

  it('con SIMD dice cuántos carriles trabajan, y con hilos, de quién es la celda', () => {
    const p9 = abrir({ version: 'P9' });
    const relato = relatoDeLaMemoria(p9, examen(p9));
    expect(relato).toMatch(/Se calcula a la vez que otras 3: trabajan 4 de los 16 carriles\./u);
    expect(relato).toMatch(/Las fuerzas de su celda las suma el hilo 7\.$/u);
  });

  it('en P7 avisa si su celda cae en dos bloques, y en P5 no dice cuántas van juntas', () => {
    const p7 = Array.from({ length: 64 }, (_, id) => {
      const sesion = abrir({ version: 'P7', seguida: id });
      return relatoDeLaMemoria(sesion, examen(sesion));
    });
    expect(p7.some((relato) => /Las \d+ de su celda caen en más de un bloque\./u.test(relato))).toBe(true);
    expect(p7.some((relato) => !relato.includes('más de un bloque'))).toBe(true);
    const p5 = abrir({ version: 'P5' });
    expect(relatoDeLaMemoria(p5, examen(p5))).toMatch(/lo decide el compilador\.$/u);
  });

  it('si está sola en su celda, trabaja un carril', () => {
    const sola = abrir({ version: 'P6', cuantas: 1, seguida: 0 });
    expect(relatoDeLaMemoria(sola, examen(sola))).toMatch(
      /Se calcula ella sola: trabaja 1 de los 16 carriles\.$/u,
    );
  });

  it('el hilo es el que tiene la celda en su tramo', () => {
    const p8 = abrir({ version: 'P8' });
    // Dieciséis celdas entre ocho hilos: dos seguidas para cada uno.
    expect(hiloQueLaCalcula(p8, examen(p8))).toBe(Math.floor(examen(p8).vecindario.celda / 2));
    expect(hiloQueLaCalcula(abrir(), examen(abrir()))).toBeNull();
  });

  it('sin seguir a ninguna, cuenta las comparaciones del paso', () => {
    const p0 = abrir({ version: 'P0', seguida: null });
    expect(relatoDeLaMemoria(p0, null)).toBe(
      'En el próximo paso se harán 4032 comparaciones entre partículas.',
    );
    const una = abrir({ cuantas: 1, seguida: null });
    expect(relatoDeLaMemoria(una, null)).toBe(
      'En el próximo paso se harán 0 comparaciones entre partículas.',
    );
  });

  it('nombra un trozo por lo que es y dónde está', () => {
    const [, x] = examen(abrir()).trozos;
    if (x === undefined) throw new Error('falta la x');
    expect(relatoDelTrozo({ id: 37, trozo: x })).toBe('x de la 37: bytes 3604 a 3607');
  });

  it('los bytes de un número van del signo al de menos peso, con las direcciones hacia abajo', () => {
    const visto = examen(abrir());
    expect(bytesDe(visto, 'x')).toEqual([
      { hexadecimal: '40', direccion: 3607 },
      { hexadecimal: '13', direccion: 3606 },
      { hexadecimal: 'EC', direccion: 3605 },
      { hexadecimal: 'C7', direccion: 3604 },
    ]);
  });
});

describe('lo que pasa al tocarla', () => {
  it.each([
    [
      'x',
      -2.5,
      'Con ese bit, la x sería −2,5 y la partícula quedaría fuera de la caja. Se queda como estaba.',
    ],
    [
      'vx',
      'infinito',
      'Con ese bit, la velocidad en x sería infinito y la partícula cruzaría la caja entera en un solo paso. Se queda como estaba.',
    ],
    [
      'vy',
      'NaN',
      'Con ese bit, la velocidad en y dejaría de ser un número: es un NaN. Se queda como estaba.',
    ],
  ] as const)('explica por qué no se puede: %s = %s', (campo, valor, texto) => {
    expect(relatoDelRechazo(campo, valor)).toBe(texto);
  });

  it('cuenta hasta dónde ha llegado el cambio, de una a todas', () => {
    const sesion = abrir();
    sesion.cambiarBit('x', 0);
    const contar = (): string => {
      const contagio = sesion.contagio();
      return contagio === null ? '' : relatoDelContagio(sesion, contagio);
    };
    expect(contar()).toMatch(/^Acabas de tocar la 37\. Hay una partícula con algún bit distinto/u);
    sesion.irA(11);
    expect(contar()).toMatch(/^Hace 10 pasos que tocaste la 37\. Hay \d+ partículas con algún bit distinto/u);
    sesion.irA(400);
    expect(contar()).toMatch(/^Hace 399 pasos que tocaste la 37\. Ya no queda ninguna con los bits/u);
  });

  it('cambiar un bit y devolverlo deja todas iguales, y se dice', () => {
    const sesion = abrir();
    sesion.cambiarBit('x', 0);
    sesion.cambiarBit('x', 0);
    const contagio = sesion.contagio();
    if (contagio === null) throw new Error('no se ha tocado');
    expect(relatoDelContagio(sesion, contagio)).toBe(
      'Acabas de tocar la 37. Todas tienen los mismos bits que si no la hubieras tocado.',
    );
  });

  it('la huella dice con qué programas coincide', () => {
    expect(relatoDeLaHuella(abrir({ version: 'P7' }))).toBe(
      'Es la que escriben todas, de P1 a P10, con 64 partículas, 1 paso y la semilla 2026.',
    );
    expect(relatoDeLaHuella(abrir({ version: 'P0', cuantas: 1 }))).toBe(
      'Es la que escribe P0 con 1 partícula, 1 paso y la semilla 2026.',
    );
    const tocada = abrir();
    tocada.cambiarBit('x', 0);
    expect(relatoDeLaHuella(tocada)).toBe('La has tocado, así que ningún programa da esta huella.');
  });
});

it('lo que oye quien no ve la caja', () => {
  const sesion = abrir();
  expect(anuncioDe(examen(sesion), 1)).toBe(
    'Paso 1. Partícula 37, x 2,311, y 3,971, en el sitio 56. La empujan 5.',
  );
});

it('las frases de las versiones acaban en punto y no pasan de dos renglones', () => {
  for (const { cambio } of Object.values(VERSIONES)) {
    expect(cambio).toMatch(/\.$/u);
    expect(cambio.length).toBeLessThan(110);
  }
});

describe('el sitio que se guarda para cada texto', () => {
  const cabe = (texto: string, moldes: readonly string[]): void => {
    expect(texto.length, texto).toBeLessThanOrEqual(Math.max(...moldes.map(({ length }) => length)));
  };
  const VISTAS = Object.keys(VERSIONES).filter(esVersion);

  it.each(VISTAS)('en %s nada de lo que se dice es más largo que su molde', (version) => {
    for (const cuantas of [1, 4, 64, 256]) {
      const sesion = new Sesion({ version, cuantas, semilla: 2026, pasos: 0, seguida: 0 });
      for (let k = 0; k < 24; k += 1) {
        if (k === 8) sesion.coger(0, 0);
        if (k === 12) sesion.soltar(3, -4);
        if (k === 16) sesion.cambiarBit('vx', 27);
        sesion.seguir((k * 7) % cuantas);
        sesion.avanzar();
        const visto = examen(sesion);
        cabe(relatoDelEmpuje(visto), LO_MAS_LARGO.empuje);
        cabe(relatoDeLaMemoria(sesion, visto), LO_MAS_LARGO.lectura);
        cabe(relatoDeLaHuella(sesion), LO_MAS_LARGO.huella);
        const contagio = sesion.contagio();
        if (contagio !== null) cabe(relatoDelContagio(sesion, contagio), LO_MAS_LARGO.contagio);
      }
    }
  });

  it.each([1e38, -3.4e38, 'infinito', 'NaN'] as const)('tampoco lo que se dice al rechazar %s', (valor) => {
    for (const campo of ['x', 'y', 'vx', 'vy'] as const)
      cabe(relatoDelRechazo(campo, valor), LO_MAS_LARGO.rechazo);
  });
});
