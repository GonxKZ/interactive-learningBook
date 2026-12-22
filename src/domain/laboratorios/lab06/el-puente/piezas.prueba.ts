import { describe, expect, it } from 'vitest';
import type { PiezaViva } from '../../nucleo/motor.ts';
import { leerMesa, leerPiezas } from '../comun/_pruebas/lectura.ts';
import type { Estado } from './estado.ts';
import { mesa } from './mesa.ts';
import { motor } from './motor.ts';
import type { Configuracion } from './tipos.ts';

const NODO: Configuracion = {
  programa: 'nodo-de-textos',
  puentes: true,
  lineas: [
    { como: 'propia', metodo: 'poner', argumento: 'texto' },
    { como: 'cruda', metodo: 'poner', argumento: 'entero' },
    { como: 'generica', metodo: 'poner', argumento: 'entero' },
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
    const hojas = [tras(NODO, 1), tras(NODO, 6), tras(NODO, 30), tras(CAJA, 30)].map((estado) => {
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
    'codigo/nodo/compare-to',
    'codigo/nodo/poner/algo',
    'clases/caja',
    'clases/nodo/puente-poner',
    'clases/nodo-de-textos/dame',
    'objeto/nada',
    'objeto/dentro/algo',
    'lineas/linea-5',
    'lineas/linea-0',
    'lineas/linea-01',
    'lineas/linea-1/algo',
    'lineas/nada',
  ])('%s', (id) => {
    expect(motor.examinar(tras(NODO, 30), id)).toBeNull();
  });

  it('las clases aparecen según se compilan, y la cuenta solo está en las hijas', () => {
    expect(motor.examinar(tras(NODO, 0), 'clases/nodo')).toBeNull();
    expect(motor.examinar(tras(NODO, 1), 'clases/nodo')?.partes).toEqual(['clases/nodo/poner']);
    expect(motor.examinar(tras(NODO, 1), 'clases/nodo/dame')).toBeNull();
    expect(motor.examinar(tras(CAJA, 0), 'objeto/cuenta')).toBeNull();
    expect(motor.examinar(tras(CAJA, 0), 'codigo/comparable')).toBeNull();
  });
});
