import { describe, expect, it } from 'vitest';
import type { PiezaViva } from '../../nucleo/motor.ts';
import { leerMesa, leerPiezas } from '../comun/_pruebas/lectura.ts';
import type { Estado } from './estado.ts';
import { mesa } from './mesa.ts';
import { motor } from './motor.ts';
import type { Configuracion } from './tipos.ts';

const BUZON: Configuracion = {
  programa: 'buzon-de-cartas',
  puentes: true,
  lineas: [
    { como: 'propia', metodo: 'echa', argumento: 'texto' },
    { como: 'cruda', metodo: 'echa', argumento: 'entero' },
    { como: 'generica', metodo: 'echa', argumento: 'entero' },
    { como: 'propia', metodo: 'dame' },
  ],
};
const CAJA: Configuracion = {
  programa: 'caja',
  puentes: true,
  lineas: [{ como: 'generica', metodo: 'compareTo', argumento: 'caja' }],
};

function tras(configuracion: Configuracion, pasos: number): Estado {
  let estado = motor.iniciar(configuracion);
  for (let paso = 0; paso < pasos; paso += 1) ({ estado } = motor.reducir(estado, { tipo: 'paso' }));
  return estado;
}

describe('lo que lee el lector', () => {
  it('es lo que se revisó', async () => {
    await expect(leerMesa(mesa)).toMatchFileSnapshot('_pruebas/lectura.txt');
  });

  it('cada pieza dice qué es, cuánto vale y a dónde lleva', async () => {
    const hojas = [tras(BUZON, 1), tras(BUZON, 6), tras(BUZON, 30), tras(CAJA, 30)].map((estado) => {
      const examinar = (id: string): PiezaViva | null => motor.examinar(estado, id);
      const explicaciones = new Set<string>();
      const abrir = (id: string): void => {
        const pieza = examinar(id);
        if (pieza === null) return;
        explicaciones.add(`${pieza.nombre}: ${pieza.explicacion}`);
        pieza.partes.forEach(abrir);
      };
      motor.piezas(estado).forEach(abrir);
      return [...motor.piezas(estado).flatMap((id) => leerPiezas(examinar, id)), '', ...explicaciones].join(
        '\n',
      );
    });
    await expect(`${hojas.join('\n\n')}\n`).toMatchFileSnapshot('_pruebas/piezas.txt');
  });
});

describe('las piezas que no existen', () => {
  it.each([
    'nada',
    'codigo/caja',
    'codigo/buzon/compare-to',
    'codigo/buzon/echa/algo',
    'clases/caja',
    'clases/buzon/puente-echa',
    'clases/buzon-de-cartas/dame',
    'objeto/nada',
    'objeto/dentro/algo',
    'lineas/linea-5',
    'lineas/linea-0',
    'lineas/linea-01',
    'lineas/linea-1/algo',
    'lineas/nada',
  ])('%s', (id) => {
    expect(motor.examinar(tras(BUZON, 30), id)).toBeNull();
  });

  it('las clases aparecen según se compilan, y la cuenta solo está en las hijas', () => {
    expect(motor.examinar(tras(BUZON, 0), 'clases/buzon')).toBeNull();
    expect(motor.examinar(tras(BUZON, 1), 'clases/buzon')?.partes).toEqual(['clases/buzon/echa']);
    expect(motor.examinar(tras(BUZON, 1), 'clases/buzon/dame')).toBeNull();
    expect(motor.examinar(tras(CAJA, 0), 'objeto/cuenta')).toBeNull();
    expect(motor.examinar(tras(CAJA, 0), 'codigo/comparable')).toBeNull();
  });
});
