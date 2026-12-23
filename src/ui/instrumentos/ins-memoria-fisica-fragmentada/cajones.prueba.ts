import { describe, expect, it } from 'vitest';
import { mesaDeLaMemoriaFragmentada } from '#dominio/instrumentos/ins-memoria-fisica-fragmentada/instrumento.ts';
import type {
  Accion,
  Configuracion,
  Estado,
} from '#dominio/instrumentos/ins-memoria-fisica-fragmentada/motor.ts';
import { apuntadaEn, comoEsta, dondeEsta, idDeOcupante, loQueSeMoveria, viajesDe } from './cajones.ts';

const { motor, escenarios } = mesaDeLaMemoriaFragmentada;
const tocar = (pagina: number): Accion => ({ tipo: 'tocar', region: 0, pagina });
const conPolitica = (politica: Configuracion['politica']): Estado =>
  motor.iniciar({ memoria: '.'.repeat(48), regiones: 2, politica, compacta: false, guion: [] });

const primera = ({ regiones: [region] }: Estado): Estado['regiones'][number] => {
  if (region === undefined) throw new Error('falta la región');
  return region;
};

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

describe('cómo se ve una región después de escribir en su página 3', () => {
  it.for([
    ['enorme-al-tocar', 'sin-usar', { donde: 'bloque 0', como: 'página enorme' }],
    ['reservar', 'sin-marco', { donde: 'bloque 0', como: 'reservado' }],
    ['pequenas', 'sin-marco', { donde: 'páginas sueltas', como: null }],
  ] as const)('con «%s», la 4 está %s', ([politica, laCuatro, donde]) => {
    const region = primera(motor.reducir(conPolitica(politica), tocar(3)).estado);
    expect(comoEsta(region, 3)).toBe('usada');
    expect(comoEsta(region, 4)).toBe(laCuatro);
    expect(dondeEsta(region)).toEqual(donde);
  });

  it('antes de escribir no tiene ningún marco', () => {
    expect(dondeEsta(primera(conPolitica('reservar')))).toEqual({ donde: 'sin marcos', como: null });
  });
});

describe('la página que señala la tira', () => {
  const { estado } = motor.reducir(conPolitica('pequenas'), tocar(3));

  it('se escribe, y si ya está escrita, se suelta', () => {
    expect(apuntadaEn(estado, 3)).toMatchObject({
      accion: { tipo: 'soltar', region: 0, pagina: 3 },
      rotulo: 'suelta A3',
    });
    expect(apuntadaEn(estado, 4)).toMatchObject({ accion: tocar(4), rotulo: 'escribe en A4' });
  });

  it('pasa de la última de una región a la primera de la siguiente', () => {
    expect(apuntadaEn(estado, 15)?.rotulo).toBe('escribe en A15');
    expect(apuntadaEn(estado, 16)).toMatchObject({ region: 1, pagina: 0, rotulo: 'escribe en B0' });
    expect(apuntadaEn(estado, 32)).toBeNull();
  });
});

describe('lo que viaja', () => {
  it('una página pequeña va de su región al marco en el que acaba', () => {
    const { estado, sucesos } = motor.reducir(conPolitica('pequenas'), tocar(3));
    const marco = estado.marcos.findIndex((ocupante) => ocupante !== null);
    expect(viajesDe(sucesos)).toEqual([{ desde: 'region-0', hacia: `marco-${marco}`, que: 'A3' }]);
  });

  it.for(['enorme-al-tocar', 'reservar'] as const)('con «%s» va el bloque a la región', (politica) => {
    const { sucesos } = motor.reducir(conPolitica(politica), tocar(3));
    expect(viajesDe(sucesos)).toEqual([{ desde: 'marco-0', hacia: 'region-0', que: 'bloque 0' }]);
  });

  it('al compactar no viaja ningún dato, porque se mueve la página', () => {
    const escena = escenarios.find(({ id }) => id === 'compactar');
    if (escena === undefined) throw new Error('falta la escena');
    const { sucesos } = motor.reducir(motor.iniciar(escena.configuracion), { tipo: 'mover' });
    expect(viajesDe(sucesos)).toEqual([]);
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
