/** Las láminas que se levantan sin que nadie les haya escrito un guion: lo que sale de cada montaje de verdad. */
import { describe, expect, test } from 'vitest';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import { leerMontaje } from '#dominio/libro/estados.ts';
import type { Exportado } from '#dominio/montaje/contrato.ts';
import { planoDe } from '#dominio/libro/plano.ts';
import { niveles } from '#dominio/montaje/montaje.ts';
import { piezasDibujadas } from './solidos.ts';

const montajes = import.meta.glob<Exportado>('/contenido/laminas/*/montaje.ts', { eager: true });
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

describe.each(montadas)('$id', ({ lamina, modulo }) => {
  const dibujo = leerMontaje(modulo, lamina.recorridos);

  test('se levanta, cada paso se puede montar y hay desde dónde mirar cada pieza dibujada', () => {
    if (dibujo === null) throw new Error('No se sabe qué dibuja');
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
