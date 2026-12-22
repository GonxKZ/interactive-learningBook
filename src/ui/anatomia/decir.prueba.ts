import { describe, expect, it } from 'vitest';
import { indexarAnatomia } from '#dominio/anatomia/anatomia.ts';
import type { Anatomia, Pieza } from '#dominio/anatomia/anatomia.ts';
import { aspectoDe } from '#dominio/anatomia/aspecto.ts';
import type { Aspecto } from '#dominio/anatomia/aspecto.ts';
import { EXPLORACION_INICIAL, explorar } from '#dominio/anatomia/exploracion.ts';
import type { Gesto } from '#dominio/anatomia/exploracion.ts';
import type { Relacion } from '#dominio/anatomia/relacion.ts';
import type { IdLamina } from '#dominio/compartido/identificadores.ts';
import { decirConsecuencias, decirEstado } from './decir.ts';
import { datosDeLamina, idsDeLaminas } from './registro.ts';

const pieza = (id: string, nombre: string, padre: string | null = null): Pieza => ({
  id,
  padre,
  nombre,
  categoria: 'ilustracion',
  queEs: 'q',
  porQue: 'p',
  sinElla: 's',
});
const replica = (hacia: string) =>
  ({
    tipo: 'necesita',
    desde: 'lider',
    hacia,
    explicacion: 'e',
    quorum: { grupo: 'réplicas', minimo: 2 },
  }) as const;

const anatomia: Anatomia = {
  piezas: [
    pieza('lider', 'Líder'),
    pieza('a', 'Réplica A'),
    pieza('b', 'Réplica B'),
    pieza('c', 'Réplica C'),
    pieza('disco', 'Disco', 'a'),
    pieza('cliente', 'Cliente'),
    pieza('sola', 'Sola'),
  ],
  relaciones: [
    replica('a'),
    replica('b'),
    replica('c'),
    { tipo: 'necesita', desde: 'cliente', hacia: 'lider', explicacion: 'Le manda las escrituras.' },
    { tipo: 'copia', desde: 'cliente', hacia: 'x', enLamina: 'lam-otra', explicacion: 'e' },
  ],
  recorridos: [],
};
const indice = indexarAnatomia(anatomia);
const tras = (...gestos: readonly Gesto[]): Aspecto =>
  aspectoDe(
    gestos.reduce((estado, gesto) => explorar(estado, gesto, anatomia, indice), EXPLORACION_INICIAL),
    anatomia,
    indice,
  );
const decir = (...gestos: readonly Gesto[]): string => decirEstado(tras(...gestos), anatomia, indice);

describe('lo que se ve, dicho con palabras', () => {
  it('sin nada señalado no dice nada', () => {
    expect(decir()).toBe('');
  });

  it('cuenta con qué se relaciona la pieza que se mira, sin lo que está en otras láminas', () => {
    expect(decir({ tipo: 'elegir', pieza: 'cliente' })).toBe('«Cliente» necesita a «Líder».');
    expect(decir({ tipo: 'senalar', pieza: 'a' })).toBe('«Réplica A» sostiene a «Líder».');
    expect(decir({ tipo: 'elegir', pieza: 'sola' })).toBe(
      '«Sola» no se relaciona con nada más en esta lámina.',
    );
  });

  it('al tocar una relación explica qué une a las dos piezas', () => {
    expect(decir({ tipo: 'elegir', pieza: 'lider' }, { tipo: 'tocar-relacion', relacion: 3 })).toBe(
      '«Cliente» necesita a «Líder». Le manda las escrituras.',
    );
  });
});

describe('de la pieza que solo se relaciona por lo que tiene dentro', () => {
  const une = (desde: string, hacia: string, enLamina?: IdLamina): Relacion => ({
    tipo: 'alimenta',
    desde,
    hacia,
    explicacion: 'e',
    ...(enLamina !== undefined && { enLamina }),
  });
  const alElegirCaja = (...relaciones: readonly Relacion[]): string => {
    const conCaja: Anatomia = {
      piezas: [
        pieza('caja', 'Caja'),
        pieza('fila', 'Fila', 'caja'),
        pieza('celda', 'Celda', 'fila'),
        pieza('bus', 'Bus'),
        pieza('orden', 'Orden'),
      ],
      relaciones,
      recorridos: [],
    };
    const suIndice = indexarAnatomia(conCaja);
    const elegida = explorar(EXPLORACION_INICIAL, { tipo: 'elegir', pieza: 'caja' }, conCaja, suIndice);
    return decirEstado(aspectoDe(elegida, conCaja, suIndice), conCaja, suIndice);
  };

  it('cuenta lo de sus partes, por hondas que estén, y siempre desde la de dentro', () => {
    expect(alElegirCaja(une('celda', 'bus'), une('orden', 'fila'))).toBe(
      'Las partes de «Caja» se relacionan así: «Celda» entrega datos a «Bus»; «Fila» recibe datos de «Orden».',
    );
  });

  it('antes lo que sale de la pieza que lo que pasa entre sus partes, y nada dos veces', () => {
    expect(alElegirCaja(une('fila', 'celda'), une('celda', 'bus'), une('celda', 'bus'))).toBe(
      'Las partes de «Caja» se relacionan así: «Celda» entrega datos a «Bus»; «Fila» entrega datos a «Celda».',
    );
  });

  it('de muchas dice cuatro y cuántas quedan', () => {
    const cuatro = [une('celda', 'bus'), une('fila', 'bus'), une('bus', 'celda'), une('bus', 'fila')];
    const dichas =
      'Las partes de «Caja» se relacionan así: «Celda» entrega datos a «Bus»; «Fila» entrega datos a «Bus»; ' +
      '«Celda» recibe datos de «Bus»; «Fila» recibe datos de «Bus».';
    expect(alElegirCaja(...cuatro)).toBe(dichas);
    expect(alElegirCaja(...cuatro, une('orden', 'fila'))).toBe(`${dichas} Dentro hay otra más.`);
    expect(alElegirCaja(...cuatro, une('orden', 'fila'), une('fila', 'orden'))).toBe(
      `${dichas} Dentro hay otras 2.`,
    );
  });

  it('si tiene relaciones propias, dice esas y no las de sus partes', () => {
    expect(alElegirCaja(une('caja', 'orden'), une('celda', 'bus'))).toBe('«Caja» entrega datos a «Orden».');
  });

  it('dice que no se relaciona con nada solo si tampoco lo hacen sus partes', () => {
    const nada = '«Caja» no se relaciona con nada más en esta lámina.';
    expect(alElegirCaja(une('bus', 'orden'))).toBe(nada);
    expect(alElegirCaja(une('celda', 'x', 'lam-otra'))).toBe(nada);
  });
});

it.each(idsDeLaminas())(
  'en «%s» no dice de ninguna pieza que no se relaciona con nada si no es verdad',
  (id) => {
    const lamina = datosDeLamina(id);
    const suIndice = indexarAnatomia(lamina);
    const madres = new Map(lamina.piezas.map(({ id: una, padre }) => [una, padre]));
    const conRelacion = new Set<string>();
    for (const { desde, hacia, enLamina } of lamina.relaciones) {
      for (const extremo of enLamina === undefined ? [desde, hacia] : []) {
        for (let una: string | null = extremo; una !== null; una = madres.get(una) ?? null)
          conRelacion.add(una);
      }
    }
    const falsas = lamina.piezas.filter(({ id: una }) => {
      const elegida = explorar(EXPLORACION_INICIAL, { tipo: 'elegir', pieza: una }, lamina, suIndice);
      const dicho = decirEstado(aspectoDe(elegida, lamina, suIndice), lamina, suIndice);
      return dicho.includes('no se relaciona con nada') && conRelacion.has(una);
    });
    expect(falsas.map(({ nombre }) => nombre)).toEqual([]);
  },
);

describe('lo que cae', () => {
  it('nada, si nadie lo necesitaba', () => {
    expect(decirConsecuencias(tras({ tipo: 'quitar', pieza: 'sola' }), indice)).toBe(
      'Sin «Sola» no cae nada más.',
    );
  });

  it('cada cosa con su motivo, y detrás de lo que se esté mirando', () => {
    expect(
      decir(
        { tipo: 'senalar', pieza: 'sola' },
        { tipo: 'quitar', pieza: 'a' },
        { tipo: 'quitar', pieza: 'b' },
      ),
    ).toBe(
      '«Sola» no se relaciona con nada más en esta lámina. Sin «Réplica A», «Réplica B» cae también: ' +
        '«Disco» (es parte de «Réplica A»); ' +
        '«Líder» (de su grupo «réplicas» quedan 1 de 3, y necesita 2); ' +
        '«Cliente» (necesita a «Líder»).',
    );
  });
});
