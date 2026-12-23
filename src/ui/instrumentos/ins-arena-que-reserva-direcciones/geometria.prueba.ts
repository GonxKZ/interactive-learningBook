import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { mesaDeLaArena } from '#dominio/instrumentos/ins-arena-que-reserva-direcciones/instrumento.ts';
import type { Accion } from '#dominio/instrumentos/ins-arena-que-reserva-direcciones/instrumento.ts';
import {
  PAGINA,
  RESERVA,
  TRAMO,
  TRAMOS,
} from '#dominio/instrumentos/ins-arena-que-reserva-direcciones/medidas.ts';
import { asomar, dondeHaPasado, loQueMide, nombresEn, parteDe, puntoEn, trozosDe } from './geometria.ts';

const { motor } = mesaDeLaArena;
const PAGINAS = RESERVA / PAGINA;

/** La arena después de hacer unas cuantas cosas, con lo que ha pasado en la última. */
function tras(...acciones: readonly Accion[]) {
  let estado = motor.iniciar({ guion: [] });
  let sucesos: ReturnType<typeof motor.reducir>['sucesos'] = [];
  for (const accion of acciones) ({ estado, sucesos } = motor.reducir(estado, accion));
  return { estado, sucesos };
}

const pide = (bytes: number): Accion => ({ tipo: 'pedir', bytes });
const escribe = (letra: string): Accion => ({ tipo: 'escribir', letra });

describe('lo que hay en cada página', () => {
  it('dos objetos se reparten la primera, y el segundo sigue en la siguiente', () => {
    const { objetos } = tras(pide(1024), pide(4096)).estado;
    expect(trozosDe(objetos, 0)).toEqual([
      { letra: 'a', desde: 0, hasta: 0.25 },
      { letra: 'b', desde: 0.25, hasta: 1 },
    ]);
    expect(trozosDe(objetos, 1)).toEqual([{ letra: 'b', desde: 0, hasta: 0.25 }]);
    expect(trozosDe(objetos, 2)).toEqual([]);
  });

  it('entre todas las páginas suman lo que mide cada objeto', () => {
    fc.assert(
      fc.property(fc.array(fc.integer({ min: 1, max: 200_000 }), { maxLength: 6 }), (medidas) => {
        const { objetos } = tras(...medidas.map(pide)).estado;
        const trozos = Array.from({ length: PAGINAS }, (_, pagina) => trozosDe(objetos, pagina)).flat();
        for (const { letra, mide } of objetos) {
          const suyos = trozos.filter((trozo) => trozo.letra === letra);
          const suma = suyos.reduce((total, { desde, hasta }) => total + (hasta - desde) * PAGINA, 0);
          expect(suma).toBe(mide);
        }
      }),
      { numRuns: 60 },
    );
  });

  it('se leen los nombres si caben, y si no, cuántos son', () => {
    const conTantos = (cuantos: number) =>
      nombresEn(trozosDe(tras(...Array.from({ length: cuantos }, () => pide(16))).estado.objetos, 0));
    expect(conTantos(0)).toBe('');
    expect(conTantos(3)).toBe('abc');
    expect(conTantos(4)).toBe('×4');
  });
});

describe('el avance y la marca dentro de su página', () => {
  it('cada byte cae en una sola, y el del final de la reserva, al final de la última', () => {
    expect(puntoEn(0, 0)).toBe(0);
    expect(puntoEn(PAGINA / 2, 0)).toBe(0.5);
    expect(puntoEn(PAGINA, 0)).toBeNull();
    expect(puntoEn(PAGINA, 1)).toBe(0);
    expect(puntoEn(RESERVA, PAGINAS - 1)).toBe(1);
    expect(puntoEn(RESERVA, PAGINAS)).toBeNull();
  });

  it('una marca que no está puesta no se dibuja', () => {
    expect(puntoEn(null, 0)).toBeNull();
  });
});

describe('las medidas', () => {
  it('la tira entera es la reserva', () => {
    expect(parteDe(0)).toBe(0);
    expect(parteDe(TRAMO)).toBe(100 / TRAMOS);
    expect(parteDe(RESERVA)).toBe(100);
  });

  it('se escriben en bytes o en KiB, según lo que se lea mejor', () => {
    expect(loQueMide(16)).toBe('16 B');
    expect(loQueMide(5000)).toBe('5000 B');
    expect(loQueMide(1024)).toBe('1 KiB');
    expect(loQueMide(512 * 1024)).toBe('512 KiB');
  });
});

describe('dónde mirar después de cada paso', () => {
  const donde = (...acciones: readonly Accion[]) => {
    const { estado, sucesos } = tras(...acciones);
    return dondeHaPasado(sucesos, estado);
  };

  it('al empezar, en la primera página', () => {
    expect(donde()).toEqual([0, 0]);
  });

  it('al pedir, en las páginas del objeto', () => {
    expect(donde(pide(PAGINA), pide(3 * PAGINA))).toEqual([1, 3]);
  });

  it('al escribir, en las que han conseguido marco, o en las suyas si ya lo tenían todas', () => {
    expect(donde(pide(100), escribe('a'), pide(2 * PAGINA), escribe('b'))).toEqual([1, 2]);
    expect(donde(pide(100), escribe('a'), pide(100), escribe('b'))).toEqual([0, 0]);
  });

  it('al entregar, en las que se han ido', () => {
    const vaciar: Accion = { tipo: 'vaciar' };
    expect(donde(pide(3 * PAGINA), escribe('a'), vaciar, { tipo: 'entregar' })).toEqual([0, 2]);
  });

  it('al volver a la marca, donde ha quedado el avance', () => {
    const [marcar, volver]: readonly Accion[] = [{ tipo: 'marcar' }, { tipo: 'volver' }];
    if (marcar === undefined || volver === undefined) throw new Error('faltan las dos');
    expect(donde(pide(2 * PAGINA), marcar, pide(9 * PAGINA), volver)).toEqual([2, 2]);
  });

  it('con la reserva llena, en la última', () => {
    const { estado } = tras(pide(RESERVA));
    expect(dondeHaPasado([], estado)).toEqual([PAGINAS - 1, PAGINAS - 1]);
  });
});

describe('cuánto se corre la hoja', () => {
  it('nada, si ya se ve', () => {
    expect(asomar(40, { arriba: 50, abajo: 90 }, 100)).toBe(40);
  });

  it('lo justo, si queda por debajo o por encima', () => {
    expect(asomar(0, { arriba: 150, abajo: 180 }, 100)).toBe(80);
    expect(asomar(200, { arriba: 150, abajo: 180 }, 100)).toBe(150);
  });

  it('si no cabe entero, enseña su principio, y nunca antes de la hoja', () => {
    expect(asomar(0, { arriba: 50, abajo: 400 }, 100)).toBe(50);
    expect(asomar(10, { arriba: -4, abajo: 20 }, 100)).toBe(0);
  });
});
