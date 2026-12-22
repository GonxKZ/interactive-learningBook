import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import lamina from '#contenido/laminas/lam-vida-de-un-bloque/lamina.ts';
import {
  EN_REPOSO,
  ETAPAS,
  LAMINAS,
  UNA_VIDA_ENTERA,
  UNO_PEQUENO,
  fisicos,
  montaje,
} from '#contenido/laminas/lam-vida-de-un-bloque/montaje.ts';
import type { Estado, Etapa } from '#contenido/laminas/lam-vida-de-un-bloque/montaje.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';

const con = (etapa: Etapa): Estado => ({ etapa, pequeno: 'en-la-bandeja' });
const estados: readonly Estado[] = [...ETAPAS.map(con), { etapa: 'sin-pedir', pequeno: 'en-uso' }];
const nombres = (estado: Estado) => montaje(estado).solidos.map(({ id }) => id);

function solido(estado: Estado, cual: string): Solido {
  const encontrado = montaje(estado).solidos.find(({ id }) => id === cual);
  if (encontrado === undefined) throw new Error(`No hay ningún sólido «${cual}»`);
  return encontrado;
}
const laminasEn = (etapa: Etapa): readonly Solido[] =>
  montaje(con(etapa)).solidos.filter(({ pieza }) => pieza === 'nucleo/paginas');

describe('el montaje de la vida de un trozo', () => {
  it('tiene un cuerpo para cada pieza de la lámina y no nombra ninguna que no exista', () => {
    const montadas = new Set(montaje(EN_REPOSO).solidos.map(({ pieza }) => pieza));
    expect(montadas).toEqual(new Set(lamina.piezas.map(({ id }) => id)));
  });

  it('conserva los mismos sólidos en todas las etapas, para que se muevan y no aparezcan', () => {
    expect(new Set(nombres(EN_REPOSO)).size).toBe(nombres(EN_REPOSO).length);
    for (const estado of estados) expect(nombres(estado)).toEqual(nombres(EN_REPOSO));
  });

  it('las láminas de memoria no se mueven al pedir, sino al escribir', () => {
    const sitios = (etapa: Etapa) => laminasEn(etapa).map(({ en }) => en);
    expect(laminasEn('sin-pedir')).toHaveLength(LAMINAS);
    for (const etapa of ['con-direcciones', 'apuntado', 'entregado', 'devuelto'] as const)
      expect(sitios(etapa)).toEqual(sitios('sin-pedir'));
    expect(sitios('escrito')).not.toEqual(sitios('sin-pedir'));
    expect(sitios('liberado')).toEqual(sitios('escrito'));
  });

  it('cada lámina puesta cae debajo de la tira, y ninguna encima de otra', () => {
    const xs = laminasEn('escrito').map(({ en }) => en[0]);
    expect(new Set(xs).size).toBe(LAMINAS);
    const direcciones = solido(con('escrito'), 'tira');
    if (!('mide' in direcciones)) throw new Error('La tira tiene que ser una caja');
    const [centro, medio] = [direcciones.en[0], direcciones.mide[0] / 2];
    for (const x of xs) expect(Math.abs(x - centro)).toBeLessThan(medio);
  });

  it('dice lo mismo que midió el programa del capítulo', async () => {
    const Resultado = z.object({ pasos: z.array(z.object({ salida: z.string() })) });
    const ruta = 'ejemplos/pedir-y-devolver-memoria/paginas/resultados.json';
    const { pasos } = Resultado.parse(JSON.parse(await readFile(ruta, 'utf8')));
    const medido = (que: string) =>
      Number(new RegExp(`^${que} +(\\d+) MiB$`, 'mu').exec(pasos[0]?.salida ?? '')?.[1]);
    const alEmpezar = medido('al empezar');
    expect(medido('pedidos 100 MiB') - alEmpezar).toBe(fisicos('entregado'));
    expect(medido('escritos') - alEmpezar).toBe(fisicos('escrito'));
    expect(medido('liberados') - alEmpezar).toBe(fisicos('devuelto'));
  });

  it('el hilo de `p` se queda puesto después de liberar y deja de alumbrar', () => {
    const hilo = (etapa: Etapa) => {
      const uno = solido(con(etapa), 'hilo-de-p');
      return { tendido: uno.forma === 'hilo' && uno.radio > 0.01, luz: uno.luz };
    };
    expect(hilo('apuntado')).toEqual({ tendido: false, luz: 0 });
    expect(hilo('entregado')).toEqual({ tendido: true, luz: 1 });
    expect(hilo('liberado')).toEqual({ tendido: true, luz: 0 });
    expect(hilo('devuelto')).toEqual({ tendido: true, luz: 0 });
  });

  it('hasta que no se escribe no hay ningún dato encendido', () => {
    expect(solido(con('entregado'), 'bytes').luz).toBe(0);
    expect(solido(con('escrito'), 'bytes').luz).toBe(1);
  });

  it('el trozo pequeño va y viene sin mover nada del núcleo', () => {
    const [bandeja, uso] = (['en-la-bandeja', 'en-uso'] as const).map((pequeno) =>
      montaje({ etapa: 'sin-pedir', pequeno }).solidos.filter(({ id }) => id !== 'trozo-pequeno'),
    );
    expect(uso).toEqual(bandeja);
    expect(UNO_PEQUENO.every(({ etapa }) => etapa === 'sin-pedir')).toBe(true);
  });

  it('tiene un estado por cada paso de sus recorridos, y las etapas van en orden', () => {
    const pasos = lamina.recorridos.map(({ pasos: suyos }) => suyos.length);
    expect([UNA_VIDA_ENTERA, UNO_PEQUENO].map(({ length }) => length)).toEqual(pasos);
    const orden = UNA_VIDA_ENTERA.map(({ etapa }) => ETAPAS.indexOf(etapa));
    expect(orden).toEqual(orden.toSorted((unos, otros) => unos - otros));
  });
});
