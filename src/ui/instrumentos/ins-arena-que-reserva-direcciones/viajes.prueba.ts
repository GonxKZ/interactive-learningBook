import { describe, expect, it } from 'vitest';
import { mesaDeLaArena } from '#dominio/instrumentos/ins-arena-que-reserva-direcciones/instrumento.ts';
import type { Accion } from '#dominio/instrumentos/ins-arena-que-reserva-direcciones/instrumento.ts';
import { viajesDe } from './viajes.ts';

const { motor, escenarios } = mesaDeLaArena;
const pide = (bytes: number): Accion => ({ tipo: 'pedir', bytes });
const [marcar, volver, vaciar, entregar] = (['marcar', 'volver', 'vaciar', 'entregar'] as const).map(
  (tipo): Accion => ({ tipo }),
);

/** Lo que se mueve en la última de unas cuantas acciones. */
function alFinalDe(...acciones: readonly (Accion | undefined)[]) {
  let anterior = motor.iniciar({ guion: [] });
  let paso: Parameters<typeof viajesDe>[0] = { anterior, estado: anterior, sucesos: [] };
  for (const accion of acciones) {
    if (accion === undefined) throw new Error('falta una acción');
    paso = { anterior, ...motor.reducir(anterior, accion) };
    anterior = paso.estado;
  }
  return viajesDe(paso);
}

describe('lo que se mueve en la arena', () => {
  it('el avance da al objeto el byte en el que empieza, y si hace falta se compromete otro tramo', () => {
    expect(alFinalDe(pide(100))).toEqual([
      { desde: 'avance', hacia: 'objeto-a', que: '0' },
      { desde: 'avance', hacia: 'comprometido', que: '+64 KiB' },
    ]);
    expect(alFinalDe(pide(100), pide(5000))).toEqual([{ desde: 'avance', hacia: 'objeto-b', que: '112' }]);
    expect(alFinalDe(pide(100), pide(100 * 1024))).toContainEqual({
      desde: 'avance',
      hacia: 'comprometido',
      que: '+64 KiB',
    });
  });

  it('al escribir, el objeto llega a su primera página nueva, y de ahí sale lo que gana la residente', () => {
    expect(alFinalDe(pide(5000), { tipo: 'escribir', letra: 'a' })).toMatchObject([
      { desde: 'objeto-a', hacia: 'pagina-0', que: 'a' },
      { desde: 'pagina-0', hacia: 'residente', que: '+8 KiB' },
    ]);
  });

  it('escribir donde ya hay marco no mueve nada', () => {
    const [enA, enB] = ['a', 'b'].map((letra): Accion => ({ tipo: 'escribir', letra }));
    expect(alFinalDe(pide(100), enA, pide(100), enB)).toEqual([]);
  });

  it('la marca se apunta el avance, y volver se lo devuelve', () => {
    expect(alFinalDe(pide(200), marcar)).toEqual([{ desde: 'avance', hacia: 'marca', que: '208' }]);
    expect(alFinalDe(pide(200), marcar, pide(1000), volver)).toEqual([
      { desde: 'marca', hacia: 'avance', que: '208' },
    ]);
  });

  it('vaciar no toca los marcos, y entregar los quita', () => {
    const escrito = [pide(5000), { tipo: 'escribir', letra: 'a' }, vaciar] as const;
    expect(alFinalDe(...escrito)).toEqual([]);
    expect(alFinalDe(...escrito, entregar)).toEqual([
      { desde: 'pagina-0', hacia: 'residente', que: '−8 KiB' },
    ]);
  });

  it('lo que no se puede hacer no mueve nada', () => {
    expect(alFinalDe(volver)).toEqual([]);
    expect(alFinalDe(pide(0))).toEqual([]);
    expect(alFinalDe(pide(2 ** 21))).toEqual([]);
  });

  it('en ninguna escena sale un dato de una página que el lector no pueda ver', () => {
    for (const { configuracion, horizonte } of escenarios) {
      let estado = motor.iniciar(configuracion);
      for (let paso = 0; paso < horizonte; paso += 1) {
        const accion = motor.siguiente(estado);
        if (accion === null) break;
        const siguiente = motor.reducir(estado, accion);
        const paginas = viajesDe({ anterior: estado, ...siguiente })
          .flatMap(({ desde, hacia }) => [desde, hacia])
          .filter((id) => id.startsWith('pagina-'))
          .map((id) => Number(id.slice('pagina-'.length)));
        for (const pagina of paginas) expect(pagina * 4096).toBeLessThan(siguiente.estado.comprometido);
        estado = siguiente.estado;
      }
    }
  });
});
