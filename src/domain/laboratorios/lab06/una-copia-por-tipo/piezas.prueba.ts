import { describe, expect, it } from 'vitest';
import type { PiezaViva } from '../../nucleo/motor.ts';
import { leerMesa, leerPiezas } from '../comun/_pruebas/lectura.ts';
import type { Estado } from './estado.ts';
import { mesa } from './mesa.ts';
import { motor } from './motor.ts';
import type { Configuracion } from './tipos.ts';

const CONFIGURACION: Configuracion = {
  compiladores: ['cpp', 'rust', 'java'],
  usos: [
    { archivo: 1, tipo: 'int' },
    { archivo: 2, tipo: 'int' },
    { archivo: 2, tipo: 'texto' },
  ],
};

function tras(pasos: number): Estado {
  let estado = motor.iniciar(CONFIGURACION);
  for (let paso = 0; paso < pasos; paso += 1) ({ estado } = motor.reducir(estado, { tipo: 'paso' }));
  return estado;
}

describe('lo que lee el lector', () => {
  it('es lo que se revisó', async () => {
    await expect(leerMesa(mesa)).toMatchFileSnapshot('_pruebas/lectura.txt');
  });

  it('cada pieza dice qué es, cuánto vale y a dónde lleva', async () => {
    const hojas = [2, 4].map((pasos) => {
      const estado = tras(pasos);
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
    'go',
    'cpp/copias',
    'cpp/maximo',
    'cpp/archivo-3',
    'cpp/archivo-1/double',
    'cpp/uso-4',
    'cpp/uso-0',
    'cpp/uso-01',
    'cpp/programa/long',
    'cpp/nada',
    'cpp/programa/int/algo',
    'java/programa',
    'java/copias',
    'rust/copias/double',
  ])('%s', (id) => {
    expect(motor.examinar(tras(4), id)).toBeNull();
  });

  it('el programa solo existe cuando se ha hecho, y las copias cuando hay alguna', () => {
    expect(motor.examinar(tras(3), 'cpp/programa')).toBeNull();
    expect(motor.examinar(tras(4), 'cpp/programa')).not.toBeNull();
    expect(motor.examinar(tras(0), 'rust/copias')).toBeNull();
    expect(motor.examinar(tras(1), 'rust/copias')).not.toBeNull();
    expect(motor.examinar(motor.iniciar({ ...CONFIGURACION, compiladores: ['cpp'] }), 'java')).toBeNull();
  });
});
