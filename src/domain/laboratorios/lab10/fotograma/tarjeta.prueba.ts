import { describe, expect, it } from 'vitest';
import { compilarPases } from './compilar.ts';
import type { Plan } from './compilar.ts';
import type { Pase } from './grafo.ts';
import { ejecutar, ENTRE_PASES, escribir, finDe } from './tarjeta.ts';
import type { Tarjeta } from './tarjeta.ts';

const APAGADA: Tarjeta = { empezo: 0, ejecutados: [], memoria: [] };

function pasar(plan: Plan, sin: readonly string[] = [], desde: Tarjeta = APAGADA) {
  let tarjeta = desde;
  const barreras = plan.barreras.filter(({ id }) => !sin.includes(id));
  const pasos = plan.pases.map((pase) => {
    const paso = ejecutar(plan, barreras, tarjeta, pase);
    tarjeta = paso.tarjeta;
    return paso;
  });
  return { tarjeta, pasos, averias: pasos.flatMap(({ averias }) => averias) };
}

describe('escribir en la memoria', () => {
  const trozo = (desde: number, hasta: number, recurso: 'luz' | 'color') => ({
    desde,
    hasta,
    recurso,
    pase: 'tono' as const,
  });

  it('tapa lo que haya debajo y deja lo que asoma', () => {
    const memoria = escribir(escribir([], trozo(0, 10, 'luz')), trozo(3, 6, 'color'));
    expect(memoria).toEqual([trozo(0, 3, 'luz'), trozo(3, 6, 'color'), trozo(6, 10, 'luz')]);
    expect(escribir(memoria, trozo(0, 10, 'color'))).toEqual([trozo(0, 10, 'color')]);
    // Al lado no es encima.
    expect(escribir([trozo(0, 3, 'luz')], trozo(3, 6, 'color'))).toHaveLength(2);
  });
});

describe('cuándo empieza cada pase', () => {
  const lista: readonly Pase[] = [
    { id: 'profundidad', lee: [], escribe: ['profundidad'], dura: 1000 },
    { id: 'mapa-de-sombras', lee: [], escribe: ['sombras'], dura: 500 },
    { id: 'iluminar', lee: ['profundidad', 'sombras'], escribe: ['imagen'], dura: 300 },
    { id: 'presentar', lee: ['imagen'], escribe: [], dura: 100 },
  ];
  const plan = compilarPases(lista, 'sin-compartir');

  it('en cuanto puede, y con una barrera, cuando acaba el otro', () => {
    const { pasos, tarjeta, averias } = pasar(plan);
    expect(pasos.map(({ ejecucion: { inicio, fin } }) => [inicio, fin])).toEqual([
      [0, 1000],
      [ENTRE_PASES, 600],
      [1000, 1300],
      [1300, 1400],
    ]);
    expect(pasos.map(({ espera }) => espera?.id ?? null)).toEqual([
      null,
      null,
      'profundidad/iluminar/profundidad',
      'iluminar/presentar/imagen',
    ]);
    expect(averias).toEqual([]);
    expect(finDe(tarjeta)).toBe(1400);
    expect(finDe({ empezo: 7, ejecutados: [] })).toBe(7);
  });

  it('sin la barrera, lee lo que hay a medio escribir', () => {
    const { averias, pasos } = pasar(plan, ['profundidad/iluminar/profundidad']);
    // Espera a las sombras, que acaban a los 600: la profundidad va por el 60 %.
    expect(pasos[2]?.ejecucion.inicio).toBe(600);
    expect(averias).toEqual([
      { tipo: 'a-medias', pase: 'iluminar', recurso: 'profundidad', de: 'profundidad', escrito: 0.6 },
    ]);
  });
});

describe('compartir el sitio sin esperar', () => {
  // La luz hereda el sitio del color, que lee «difuminar».
  const lista: readonly Pase[] = [
    { id: 'geometria', lee: [], escribe: ['color'], dura: 200 },
    { id: 'difuminar', lee: ['color'], escribe: ['imagen'], dura: 900 },
    { id: 'iluminar', lee: [], escribe: ['luz'], dura: 300 },
    { id: 'tono', lee: ['luz', 'imagen'], escribe: ['imagen'], dura: 100 },
    { id: 'presentar', lee: ['imagen'], escribe: [], dura: 100 },
  ];
  const plan = compilarPases(lista, 'segun-llegan');

  it('escribe encima de lo que otro está leyendo', () => {
    expect(pasar(plan).averias).toEqual([]);
    expect(pasar(plan, ['difuminar/iluminar/luz']).averias).toEqual([
      { tipo: 'pisa', pase: 'iluminar', recurso: 'luz', lector: 'difuminar', lee: 'color' },
    ]);
  });
});

describe('leer algo que ya no está', () => {
  it('dice qué hay encima y cuánto tapa', () => {
    const lista: readonly Pase[] = [
      { id: 'iluminar', lee: [], escribe: ['luz'], dura: 100 },
      { id: 'brillos', lee: ['luz'], escribe: ['brillos'], dura: 100 },
      { id: 'suavizar', lee: ['historia', 'brillos'], escribe: ['imagen'], dura: 100 },
      { id: 'guardar', lee: ['brillos'], escribe: ['historia'], dura: 100 },
      { id: 'presentar', lee: ['imagen'], escribe: [], dura: 100 },
    ];
    expect(pasar(compilarPases(lista, 'segun-llegan')).averias).toEqual([]);
    // Si nadie dice que sobrevive, la historia hereda el sitio de la luz, que mide lo mismo.
    expect(pasar(compilarPases(lista, 'segun-llegan', true)).averias).toEqual([
      { tipo: 'pisado', pase: 'suavizar', recurso: 'historia', encima: ['luz'], paginas: 254 },
    ]);
  });
});
