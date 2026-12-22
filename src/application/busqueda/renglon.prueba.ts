import { describe, expect, it } from 'vitest';
import type { Elemento } from '#dominio/conexiones/conexiones.ts';
import { renglonDe } from './renglon.ts';

const renglon = (elemento: Elemento, contexto: string, titulo = 'Una cosa') =>
  renglonDe({ elemento, titulo, contexto });

describe('lo que dice un renglón del índice', () => {
  it('un capítulo y sus apartados llevan su número, como un índice lleva la página', () => {
    expect(renglon('capitulo:tlb', 'Capítulo 2·9')).toEqual({ detalle: '', lugar: '2·9' });
    expect(renglon('seccion:tlb#dentro', '2·9 Una caché, 3 niveles')).toEqual({
      detalle: 'Una caché, 3 niveles',
      lugar: '2·9',
    });
  });

  it('un término, su nombre en inglés', () => {
    expect(renglon('termino:linea', 'Término, en inglés cache line')).toEqual({
      detalle: 'cache line',
      lugar: 'término',
    });
  });

  it('si en inglés se llama igual, o no se sabe cómo se llama, no hay nada que aclarar', () => {
    const nada = { detalle: '', lugar: 'término' };
    expect(renglon('termino:aliasing', 'Término, en inglés aliasing', 'Aliasing')).toEqual(nada);
    expect(renglon('termino:tlb', 'Término, en inglés ')).toEqual(nada);
    expect(renglon('termino:tlb', 'Término')).toEqual(nada);
  });

  it('un hito, su año; un mito, su número', () => {
    expect(renglon('hito:ms-1962', 'Historia, 1962')).toEqual({ detalle: '', lugar: '1962' });
    expect(renglon('mito:8', 'Mito 8')).toEqual({ detalle: '', lugar: 'mito 8' });
  });

  it('una obra, sus autores y su año', () => {
    expect(renglon('recurso:x', 'Tom Kilburn, D. B. G. Edwards, 1962')).toEqual({
      detalle: 'Tom Kilburn, D. B. G. Edwards',
      lugar: '1962',
    });
    expect(renglon('recurso:x', '1962')).toEqual({ detalle: '', lugar: '1962' });
  });

  it('una pieza dice de qué lámina es, y una escena de qué mesa', () => {
    expect(renglon('pieza:lam-tlb#vpn', 'Pieza de «La TLB»')).toEqual({
      detalle: 'en «La TLB»',
      lugar: 'lámina',
    });
    expect(renglon('laboratorio:lab02#cache/a', 'Escena de «La caché»')).toEqual({
      detalle: 'en «La caché»',
      lugar: 'laboratorio',
    });
  });

  it('lo que no dice más que su clase no la repite', () => {
    const solos: readonly (readonly [Elemento, string, string])[] = [
      ['lamina:lam-tlb', 'Lámina', 'lámina'],
      ['diseccion:dis-static', 'Símbolo a símbolo', 'símbolo a símbolo'],
      ['laboratorio:lab02', 'Laboratorio', 'laboratorio'],
      ['instrumento:ins-tlb', 'Instrumento', 'instrumento'],
      ['ecuacion:ec-amdahl', 'Fórmula', 'fórmula'],
      ['secuencia:sec-raft', 'Paso a paso', 'paso a paso'],
      ['rayosx:rx-mmap', 'Rayos X', 'rayos X'],
      ['hiperarista:he-memoria', 'Tema que atraviesa el libro', 'tema'],
      ['ruta:track-1', 'Ruta de lectura', 'ruta'],
      ['carpeta:03_sistema_operativo', 'Colección de la biblioteca', 'colección'],
    ];
    for (const [elemento, contexto, lugar] of solos)
      expect(renglon(elemento, contexto)).toEqual({ detalle: '', lugar });
  });

  it('un contexto que no se espera se enseña entero, y así no se pierde nada', () => {
    expect(renglon('capitulo:tlb', '')).toEqual({ detalle: '', lugar: 'capítulo' });
    expect(renglon('seccion:tlb#dentro', 'La TLB')).toEqual({ detalle: 'La TLB', lugar: 'capítulo' });
    expect(renglon('ejemplo:tlb/saltos', 'Programa de 2·9 La TLB')).toEqual({
      detalle: 'Programa de 2·9 La TLB',
      lugar: 'capítulo',
    });
  });
});
