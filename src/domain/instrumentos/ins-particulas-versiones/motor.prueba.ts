import { describe, expect, it } from 'vitest';
import { calcularFuerzas, crearEstadoInicial, ordenarPorCeldas } from '#dominio/particulas/modelo.ts';
import { carrilesDe, vueltasDe } from './carriles.ts';
import type { EstadoDeCarriles } from './carriles.ts';
import { mesaDeLasVersiones } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';
import type { EstadoDeReparto } from './reparto.ts';

function tras(configuracion: Configuracion, pasos = Infinity): { estado: Estado; textos: string[] } {
  let estado = motor.iniciar(configuracion);
  const textos: string[] = [];
  for (let dados = 0; dados < pasos; dados += 1) {
    const accion = motor.siguiente(estado);
    if (accion === null) break;
    const paso = motor.reducir(estado, accion);
    textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
    ({ estado } = paso);
  }
  return { estado, textos };
}
function reparto(hilos: 1 | 2, pasos?: number): { estado: EstadoDeReparto; textos: string[] } {
  const { estado, textos } = tras({ que: 'repartir', cuantas: 16, semilla: 2026, hilos }, pasos);
  if (estado.que !== 'repartir') throw new Error('no es un reparto');
  return { estado, textos };
}
function carriles(
  version: 'P6' | 'P7',
  semilla: number,
  pasos?: number,
  celda = 4,
): { estado: EstadoDeCarriles; textos: string[] } {
  const { estado, textos } = tras({ que: 'empujar', cuantas: 36, semilla, version, celda }, pasos);
  if (estado.que !== 'empujar') throw new Error('no son carriles');
  return { estado, textos };
}

describe('el reparto', () => {
  it('deja las partículas donde las deja el modelo, con un hilo y con dos', () => {
    const { particulas, celdasPorLado } = crearEstadoInicial(16, 2026);
    const suyas = ordenarPorCeldas(particulas, celdasPorLado).ordenadas.map(({ id }) => id);
    expect(reparto(1).estado.sitios).toEqual(suyas);
    expect(reparto(2).estado.sitios).toEqual(suyas);
    expect([reparto(1).textos.length, reparto(2).textos.length]).toEqual([36, 20]);
  });

  it('las cuentas pasan a ser sitios, y los de un hilo van detrás de los del otro', () => {
    expect(reparto(1, 16).estado.cuentas).toEqual([[6, 2, 4, 4]]);
    expect(reparto(1, 20).estado.cuentas).toEqual([[0, 6, 8, 12]]);
    expect(reparto(2, 8).estado.cuentas).toEqual([
      [6, 0, 1, 1],
      [0, 2, 3, 3],
    ]);
    expect(reparto(2, 12).estado.cuentas).toEqual([
      [0, 6, 8, 12],
      [6, 6, 9, 13],
    ]);
  });

  it('se cuenta con frases que se entienden solas', () => {
    const { textos } = reparto(1);
    expect(textos[4]).toBe('La partícula 4 está en la celda 2, y su cuenta sube a 1.');
    expect(textos[16]).toBe('La celda 0 empieza en el sitio 0.');
    expect(textos[18]).toBe('La celda 2 empieza en el sitio 8, detrás de todas las anteriores.');
    expect(textos[24]).toBe('La partícula 4 va al sitio 8, el primero que quedaba libre en la celda 2.');
    const dos = reparto(2).textos;
    expect(dos[0]).toBe('El hilo 0 cuenta la 0 en la celda 0, y el hilo 1 cuenta la 8 en la celda 2.');
    expect(dos[10]).toBe('En la celda 2, las del hilo 0 empiezan en el sitio 8 y las del hilo 1, en el 9.');
  });

  it('una cuenta apunta al primer sitio libre, y deja de hacerlo cuando su celda está llena', () => {
    const { estado } = reparto(1, 20);
    expect(motor.examinar(estado, 'cuentas-0/celda-2')?.relaciones).toMatchObject([
      { tipo: 'apunta', hacia: 'repartidas/sitio-8' },
    ]);
    expect(motor.examinar(reparto(1).estado, 'cuentas-0/celda-2')?.relaciones).toEqual([]);
    expect(motor.examinar(estado, 'cuentas-1/celda-2')).toBeNull();
    expect(motor.examinar(estado, 'repartidas/sitio-16')).toBeNull();
    expect(motor.examinar(estado, 'llegada/p-x')).toBeNull();
  });

  it('una cuenta dice qué es ahora, también a mitad de acumular', () => {
    const dice = (estado: EstadoDeReparto, hilo: number, celda: number): string | undefined =>
      motor.examinar(estado, `cuentas-${String(hilo)}/celda-${String(celda)}`)?.explicacion;
    const { estado: aMedias } = reparto(1, 18);
    expect([0, 1, 2].map((celda) => dice(aMedias, 0, celda))).toEqual([
      'La siguiente partícula de esta celda va al sitio 0.',
      'La siguiente partícula de esta celda va al sitio 6.',
      'Cuántas partículas de esta celda se han contado.',
    ]);
    expect(motor.examinar(aMedias, 'cuentas-0/celda-1')?.relaciones).toMatchObject([
      { tipo: 'apunta', hacia: 'repartidas/sitio-6' },
    ]);
    expect(dice(reparto(1).estado, 0, 2)).toBe('Ya están todas en su sitio. La última ha ido al 11.');
    const { estado: conDos } = reparto(2, 12);
    expect(dice(conDos, 1, 2)).toBe(
      'La siguiente partícula de esta celda que lleve el hilo 1 va al sitio 9.',
    );
    expect(dice(conDos, 1, 0)).toBe('El hilo 1 no lleva ninguna partícula de esta celda.');
  });
});

describe('los carriles', () => {
  it('acaban con las fuerzas del modelo, también cuando la celda está en dos bloques', () => {
    for (const semilla of [2026, 11])
      for (const version of ['P6', 'P7'] as const) {
        const { particulas, celdasPorLado } = crearEstadoInicial(36, semilla);
        const fuerzas = calcularFuerzas(ordenarPorCeldas(particulas, celdasPorLado));
        const { estado } = carriles(version, semilla);
        expect(estado.sumas.map(({ fx, fy }) => [fx, fy])).toEqual(
          fuerzas.slice(estado.desde, estado.hasta).map(({ fx, fy }) => [fx, fy]),
        );
      }
  });

  it('P7 da el doble de vueltas con la celda entre dos bloques', () => {
    expect([vueltasDe(carriles('P6', 11, 0).estado), vueltasDe(carriles('P7', 11, 0).estado)]).toEqual([
      36, 72,
    ]);
    expect([vueltasDe(carriles('P6', 2026, 0).estado), vueltasDe(carriles('P7', 2026, 0).estado)]).toEqual([
      36, 36,
    ]);
  });

  it('cada carril dice por qué suma o por qué no', () => {
    const como = (version: 'P6' | 'P7', semilla: number, pasos: number): readonly string[] =>
      carrilesDe(carriles(version, semilla, pasos).estado).map((carril) => carril.como);
    expect(como('P6', 2026, 0).slice(0, 4)).toEqual(['espera', 'espera', 'espera', 'vacio']);
    // En P7, la celda del centro empieza en el sitio 18, el carril 2 del segundo bloque.
    expect(como('P7', 2026, 0).slice(0, 6)).toEqual([
      'de-otra-celda',
      'de-otra-celda',
      'espera',
      'espera',
      'espera',
      'de-otra-celda',
    ]);
    expect(como('P6', 2026, 19)[0]).toBe('es-ella');
  });

  it('las frases cuentan las que suman', () => {
    const { textos } = carriles('P7', 11);
    expect(textos[0]).toMatch(/^Pasa la partícula \d+\. De las 3 del registro, (?:no )?suman?/u);
    expect(textos[36]).toMatch(/^Las vecinas vuelven a empezar con el otro bloque\./u);
    expect(textos.filter((texto) => texto.includes('su carril se apaga'))).toHaveLength(10);
    const vueltas = (pasos: number): string | undefined =>
      motor.examinar(carriles('P6', 11, pasos).estado, 'cuenta')?.explicacion;
    expect([0, 1, 2].map(vueltas)).toEqual([
      'Todavía no ha pasado ninguna vecina.',
      'Han pasado 16 carriles, y solo uno ha sumado algo.',
      'Han pasado 32 carriles, y 3 han sumado algo.',
    ]);
  });

  it('una celda sin partículas no tiene nada que hacer', () => {
    const { estado } = carriles('P6', 11, 0, 6);
    expect([estado.registros, motor.siguiente(estado)]).toEqual([[], null]);
    expect(motor.reducir(estado, { tipo: 'avanza' }).estado).toBe(estado);
    expect(motor.examinar(estado, 'registro')?.valor).toBe('0 de 16 suman');
  });
});

it('todas las escenas acaban dentro de su horizonte', () => {
  for (const { configuracion, comparar, horizonte } of mesaDeLasVersiones.escenarios)
    for (const una of [configuracion, comparar?.configuracion ?? configuracion])
      expect(motor.siguiente(tras(una, horizonte).estado)).toBeNull();
});
