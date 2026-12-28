import { describe, expect, it } from 'vitest';
import { total } from './banco.ts';
import type { Nombre, Paso } from './banco.ts';
import { mesaDeLosMarcadores } from './instrumento.ts';
import type { Accion, Estado } from './instrumento.ts';

const { motor, escenarios } = mesaDeLosMarcadores;
const configuracionDe = (id: string) =>
  (escenarios.find((una) => una.id === id) ?? escenarios[0]).configuracion;
const hacer = (desde: Estado, ...acciones: readonly Accion[]) => {
  let estado = desde;
  const textos: string[] = [];
  for (const accion of acciones) {
    const paso = motor.reducir(estado, accion);
    ({ estado } = paso);
    textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
  }
  return { estado, textos };
};
const hastaElFinal = (desde: Estado) => {
  let estado = desde;
  const textos: string[] = [];
  while (motor.siguiente(estado) !== null) {
    const da = hacer(estado, { tipo: 'sigue' });
    ({ estado } = da);
    textos.push(...da.textos);
  }
  return { estado, textos };
};
const llega = (de: Nombre, a: Nombre, lugar = 0): Paso => ({ tipo: 'llega', de, a, lugar });
const EMPIEZA: Paso = { tipo: 'anota', quien: 'norte' };

describe('la foto con los tubos en orden', () => {
  const { estado, textos } = hastaElFinal(motor.iniciar(configuracionDe('tres-sucursales')));
  it('apunta lo que iba de camino, y suma lo que hay', () => {
    expect(textos[2]).toBe(
      'Empieza la foto. El norte se anota con 90 y manda un marcador a cada una de las otras.',
    );
    expect(textos[7]).toBe(
      'Al norte le llegan 40 del este, y tiene 100. Ya se había anotado y el marcador del este no ha llegado, así que venían de camino, y los apunta.',
    );
    expect(textos.filter((texto) => texto.includes('La foto está hecha'))).toHaveLength(1);
    expect(total(estado.banco)).toBe(300);
    expect(motor.examinar(estado, 'foto')?.valor).toBe('suma 300');
  });
});

describe('el ejercicio de hacer que no cuadre', () => {
  const desde = motor.iniciar({ enOrden: false, guion: [] });

  it('sobra si un envío de después de anotarse adelanta al marcador', () => {
    const adelanta = hacer(desde, EMPIEZA, { tipo: 'manda', quien: 'norte' }, llega('norte', 'sur', 1));
    expect(adelanta.textos.at(-1)).toBe(
      'Al sur le llegan 10 del norte, y tiene 110. Ha adelantado a otro que salió antes.',
    );
    const { estado, textos } = hastaElFinal(adelanta.estado);
    expect(total(estado.banco)).toBe(310);
    expect(textos.join(' ')).toContain('La foto está hecha y suma 310. Hay 300, y sobran 10.');
  });
  it('falta si es el marcador el que adelanta a uno de antes', () => {
    const { estado } = hastaElFinal(
      hacer(desde, { tipo: 'manda', quien: 'norte' }, EMPIEZA, llega('norte', 'sur', 1)).estado,
    );
    expect(total(estado.banco)).toBe(290);
  });
  it('con los tubos en orden no se puede tocar el segundo', () => {
    const enOrden = motor.iniciar({ enOrden: true, guion: [] });
    const { estado } = hacer(enOrden, EMPIEZA, { tipo: 'manda', quien: 'norte' });
    const { textos } = hacer(estado, llega('norte', 'sur', 1));
    expect(textos).toEqual(['Aquí eso no cambia nada.']);
  });
});

it('se puede empezar por cualquiera, y una sola vez', () => {
  const desde = motor.iniciar({ enOrden: true, guion: [] });
  for (const quien of ['norte', 'sur', 'este'] as const) {
    const { estado } = hacer(desde, { tipo: 'anota', quien }, { tipo: 'anota', quien: 'norte' });
    expect(estado.banco.salidos).toBe(2);
    expect(total(hastaElFinal(estado).estado.banco)).toBe(300);
  }
});
