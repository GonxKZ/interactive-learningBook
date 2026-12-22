/** Las láminas que se levantan sin que nadie les haya escrito un guion: lo que sale de cada montaje de verdad. */
import { describe, expect, test } from 'vitest';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import { leerMontaje } from '#dominio/libro/estados.ts';
import type { Modulo } from '#dominio/libro/estados.ts';
import { planoDe } from '#dominio/libro/plano.ts';
import { niveles } from '#dominio/montaje/montaje.ts';
import { piezasDibujadas } from './solidos.ts';

const montajes = import.meta.glob<Modulo>('/contenido/laminas/*/montaje.ts', { eager: true });
const laminas = import.meta.glob<Lamina>('/contenido/laminas/*/lamina.ts', {
  eager: true,
  import: 'default',
});

const guiones = import.meta.glob('/contenido/laminas/*/guion.ts');

const montadas = Object.entries(montajes).flatMap(([ruta, modulo]) => {
  const lamina = laminas[ruta.replace('montaje.ts', 'lamina.ts')];
  const conGuion = ruta.replace('montaje.ts', 'guion.ts') in guiones;
  return lamina === undefined || conGuion ? [] : [{ id: lamina.id, lamina, modulo }];
});

/**
 * Las que aún no dicen cómo están en cada paso: al contarlas solo se mueve la cámara. Cuando una lo diga, se quita de
 * aquí; la lista no puede crecer.
 */
const QUIETAS: ReadonlySet<string> = new Set([
  'lam-cinco-asignadores-una-secuencia',
  'lam-con-y-sin-sistema',
  'lam-curvas-de-crecimiento',
  'lam-del-texto-al-programa',
  'lam-la-misma-direccion-otro-objeto',
  'lam-mapa-de-construcciones',
  'lam-mapa-de-errores-de-memoria',
  'lam-quien-puede-leer-este-objeto',
  'lam-slab-con-colores',
  'lam-tres-modelos-de-coste',
  'lam-un-periferico-por-dentro',
]);

describe.each(montadas)('$id', ({ id, lamina, modulo }) => {
  const dibujo = leerMontaje(modulo, lamina.recorridos);

  test('se levanta, y cada recorrido cambia el dibujo', () => {
    expect(dibujo).not.toBeNull();
    const quietos = lamina.recorridos.filter((uno) => dibujo?.cambian.has(uno.id) !== true);
    expect(quietos.map((uno) => uno.id)).toEqual(QUIETAS.has(id) ? expect.any(Array) : []);
    if (QUIETAS.has(id)) expect(quietos).not.toHaveLength(0);
  });

  test('cada paso se puede montar, y hay desde dónde mirar cada pieza dibujada', () => {
    if (dibujo === null) return;
    for (const { id: recorrido, pasos } of lamina.recorridos)
      for (const paso of pasos.keys())
        expect(dibujo.enElPaso(recorrido, paso).solidos.length).toBeGreaterThan(0);
    const plano = planoDe(lamina, dibujo);
    const dibujadas = new Set(
      niveles(dibujo.enReposo).flatMap(({ solidos }) => [...piezasDibujadas(solidos)]),
    );
    const sinCamara = plano.paradas.slice(1).filter(({ pieza, pose }) => dibujadas.has(pieza) && !pose);
    expect(sinCamara).toEqual([]);
    expect(plano.paradas.some(({ enLaEstampa }) => enLaEstampa !== undefined)).toBe(true);
  });
});
