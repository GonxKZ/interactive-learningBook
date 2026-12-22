import { describe, expect, it } from 'vitest';
import { capitulo, volumen } from '#dominio/curriculo/_pruebas/plan.ts';
import { fichaDeCapitulo } from './capitulo.ts';

const PLAN = [
  volumen(
    1,
    capitulo('bits', { titulo: 'Todo son bits' }),
    capitulo('puertas', { titulo: 'Puertas', prerrequisitos: ['bits'] }),
  ),
  volumen(
    2,
    capitulo('procesos', {
      titulo: 'Un programa en marcha',
      pregunta: '¿Qué es un programa cuando se ejecuta?',
      promesa: 'Sabrás qué guarda el sistema de cada programa.',
      prerrequisitos: ['bits', 'puertas'],
      dialogaCon: ['hilos'],
    }),
    capitulo('hilos', { titulo: 'Varios a la vez' }),
  ),
];

/** Los que ya tienen texto. */
const ESCRITOS = new Set(['puertas', 'procesos']);

describe('ficha de un capítulo', () => {
  it('dice cómo se llama, qué pregunta abre y en qué lugar del libro está', () => {
    const ficha = fichaDeCapitulo(PLAN, 'procesos', ESCRITOS);
    expect(ficha).toMatchObject({
      id: 'procesos',
      titulo: 'Un programa en marcha',
      pregunta: '¿Qué es un programa cuando se ejecuta?',
      promesa: 'Sabrás qué guarda el sistema de cada programa.',
      numeracion: { volumen: 2, numero: 1, etiqueta: '2·1' },
      volumen: { numero: 2, nombre: 'Silicio', titulo: 'T' },
    });
  });

  it('el anterior y el siguiente siguen el orden de lectura, también de un volumen a otro', () => {
    const ficha = fichaDeCapitulo(PLAN, 'procesos', ESCRITOS);
    expect(ficha?.anterior).toEqual({ id: 'puertas', titulo: 'Puertas', etiqueta: '1·2', escrito: true });
    expect(ficha?.siguiente).toEqual({
      id: 'hilos',
      titulo: 'Varios a la vez',
      etiqueta: '2·2',
      escrito: false,
    });
    expect(fichaDeCapitulo(PLAN, 'bits', ESCRITOS)?.anterior).toBeNull();
    expect(fichaDeCapitulo(PLAN, 'hilos', ESCRITOS)?.siguiente).toBeNull();
  });

  it('dice qué parte del libro queda atrás al abrirlo, de 0 a 1', () => {
    const leido = (id: string) => fichaDeCapitulo(PLAN, id, ESCRITOS)?.leido;
    expect(['bits', 'puertas', 'procesos', 'hilos'].map(leido)).toEqual([0, 0.25, 0.5, 0.75]);
  });

  it('nombra los capítulos que conviene haber leído y con los que dialoga', () => {
    const ficha = fichaDeCapitulo(PLAN, 'procesos', ESCRITOS);
    expect(ficha?.prerrequisitos).toEqual([
      { id: 'bits', titulo: 'Todo son bits', etiqueta: '1·1', escrito: false },
      { id: 'puertas', titulo: 'Puertas', etiqueta: '1·2', escrito: true },
    ]);
    expect(ficha?.dialogaCon).toEqual([
      { id: 'hilos', titulo: 'Varios a la vez', etiqueta: '2·2', escrito: false },
    ]);
  });

  it('un capítulo que no está en el plan no tiene ficha', () => {
    expect(fichaDeCapitulo(PLAN, 'no-existe', ESCRITOS)).toBeNull();
  });

  it('nombrar un capítulo que no está en el plan es un error del plan, y lo dice', () => {
    const roto = [volumen(1, capitulo('bits', { prerrequisitos: ['perdido'] }))];
    expect(() => fichaDeCapitulo(roto, 'bits', ESCRITOS)).toThrow(
      /«bits» pide «perdido», que no está en el plan/u,
    );
  });
});
