import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { mesaDeLaMemoriaFragmentada } from '#dominio/instrumentos/ins-memoria-fisica-fragmentada/instrumento.ts';
import { MARCOS_POR_BLOQUE } from '#dominio/instrumentos/ins-memoria-fisica-fragmentada/memoria.ts';
import type { Accion } from '#dominio/instrumentos/ins-memoria-fisica-fragmentada/motor.ts';
import { alTocar, comoEsta, idDeOcupante, LADO, loQueSeMoveria, sitioDelMarco } from './bandejas.ts';

const { motor, escenarios } = mesaDeLaMemoriaFragmentada;
const tocar = (pagina: number): Accion => ({ tipo: 'tocar', region: 0, pagina });
const conPolitica = (politica: 'enorme-al-tocar' | 'reservar') =>
  motor.iniciar({ memoria: '.'.repeat(48), regiones: 1, politica, compacta: false, guion: [] });

describe('las bandejas', () => {
  test.prop([fc.integer({ min: 0, max: 95 })])(
    'cada marco tiene su hueco, y desde el hueco se vuelve al marco',
    (marco) => {
      const { bloque, columna, fila } = sitioDelMarco(marco);
      expect(columna).toBeLessThan(LADO);
      expect(fila).toBeLessThan(LADO);
      expect(bloque * MARCOS_POR_BLOQUE + fila * LADO + columna).toBe(marco);
    },
  );

  it('cada página que hay en la memoria se examina con el nombre que le da el dibujo', () => {
    for (const { configuracion } of escenarios) {
      let estado = motor.iniciar(configuracion);
      for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
        ({ estado } = motor.reducir(estado, accion));
        for (const ocupante of estado.marcos) {
          if (ocupante !== null) expect(motor.examinar(estado, idDeOcupante(ocupante))).not.toBeNull();
        }
      }
    }
  });
});

describe('lo que hace tocar una página', () => {
  it('con la enorme, las otras quince llegan sin que nadie las haya usado', () => {
    const { estado } = motor.reducir(conPolitica('enorme-al-tocar'), tocar(3));
    const [region] = estado.regiones;
    if (region === undefined) throw new Error('falta la región');
    expect(comoEsta(region, 3)).toBe('usada');
    expect(comoEsta(region, 4)).toBe('sin-usar');
  });

  it('reservando, las otras quince siguen sin marco', () => {
    const { estado } = motor.reducir(conPolitica('reservar'), tocar(3));
    const [region] = estado.regiones;
    if (region === undefined) throw new Error('falta la región');
    expect(comoEsta(region, 4)).toBe('sin-marco');
  });

  it('una escrita se suelta, y las demás se escriben', () => {
    expect(alTocar(1, 5, 'usada')).toEqual({ tipo: 'soltar', region: 1, pagina: 5 });
    expect(alTocar(1, 5, 'sin-usar')).toEqual({ tipo: 'tocar', region: 1, pagina: 5 });
    expect(alTocar(1, 5, 'sin-marco')).toEqual({ tipo: 'tocar', region: 1, pagina: 5 });
  });
});

it('lo que se señala para compactar es lo que después se mueve', () => {
  const escena = escenarios.find(({ id }) => id === 'compactar');
  if (escena === undefined) throw new Error('falta la escena');
  const antes = motor.iniciar(escena.configuracion);
  const va = loQueSeMoveria(antes);
  if (va === null) throw new Error('no se mueve nada');
  const { estado } = motor.reducir(antes, { tipo: 'mover' });
  expect(estado.marcos[va.de]).toBeNull();
  expect(estado.marcos[va.a]).toEqual(antes.marcos[va.de]);
});
