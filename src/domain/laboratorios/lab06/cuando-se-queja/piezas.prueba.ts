import { describe, expect, it } from 'vitest';
import type { PiezaViva } from '../../nucleo/motor.ts';
import { leerMesa, leerPiezas } from '../comun/_pruebas/lectura.ts';
import type { Estado } from './estado.ts';
import { mesa } from './mesa.ts';
import { motor } from './motor.ts';
import { LENGUAJES } from './tipos.ts';
import type { Configuracion, Lenguaje } from './tipos.ts';

const CARTA: Configuracion = { pide: 'comparar', tipo: 'carta', empatan: true };
const SELLO: Configuracion = { pide: 'las-dos', tipo: 'sello', empatan: false };

function tras(configuracion: Configuracion, momentos: number): Estado {
  let estado = motor.iniciar(configuracion);
  for (let paso = 0; paso < momentos; paso += 1) ({ estado } = motor.reducir(estado, { tipo: 'momento' }));
  return estado;
}

describe('lo que lee el lector', () => {
  it('es lo que se revisó', async () => {
    await expect(leerMesa(mesa)).toMatchFileSnapshot('_pruebas/lectura.txt');
  });

  it('cada pieza dice qué es, cuánto vale y a dónde lleva', async () => {
    const hojas = [tras(CARTA, 0), tras(CARTA, 4), tras(SELLO, 4)].map((estado) => {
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
    'funcion/nada',
    'funcion/mostrar/algo',
    'tipo/nada',
    'franjas/c',
    'franjas/rust/nada',
    'franjas/rust/linea-0',
    'franjas/rust/linea-01',
    'franjas/rust/linea-7',
    'franjas/rust/llamada',
    'franjas/rust/queja-al-compilar/algo',
    'franjas/rust/queja-al-usar',
    'franjas/rust/queja-al-escribir',
  ])('%s', (id) => {
    expect(motor.examinar(tras(CARTA, 4), id)).toBeNull();
  });

  it('las líneas aparecen al escribirla, la llamada al usarla y la queja cuando la hay', () => {
    const hay = (momentos: number, id: string): boolean => motor.examinar(tras(CARTA, momentos), id) !== null;
    expect([0, 1].map((momento) => hay(momento, 'franjas/python/linea-1'))).toEqual([false, true]);
    expect([2, 3, 4].map((momento) => hay(momento, 'franjas/python/llamada'))).toEqual([false, true, true]);
    expect([3, 4].map((momento) => hay(momento, 'franjas/python/queja-al-ejecutar'))).toEqual([false, true]);
  });
});

describe('cada queja apunta a lo que señala', () => {
  const apunta = (configuracion: Configuracion, lenguaje: Lenguaje): readonly string[] => {
    const estado = tras(configuracion, 4);
    return estado.franjas[lenguaje].quejas.flatMap(
      ({ momento }) =>
        motor
          .examinar(estado, `franjas/${lenguaje}/queja-al-${momento}`)
          ?.relaciones.map(({ hacia }) => hacia) ?? [],
    );
  };

  it('dentro de la función o a la llamada', () => {
    expect(apunta(CARTA, 'cpp')).toEqual(['franjas/cpp/linea-5']);
    expect(apunta(CARTA, 'rust')).toEqual(['franjas/rust/linea-4']);
    expect(apunta(CARTA, 'python')).toEqual(['franjas/python/linea-4']);
    expect(apunta(SELLO, 'java')).toEqual(['franjas/java/llamada']);
    expect(apunta(SELLO, 'typescript')).toEqual([]);
    expect(apunta({ pide: 'comparar', tipo: 'punto', empatan: false }, 'typescript')).toEqual([
      'franjas/typescript/linea-4',
      'franjas/typescript/llamada',
      'franjas/typescript/linea-2',
    ]);
  });

  it('a todas las líneas que fallan al compilar, y solo a la primera al ejecutar', () => {
    const punto: Configuracion = { pide: 'nada', tipo: 'punto', empatan: true };
    expect(apunta(punto, 'cpp')).toEqual([
      'franjas/cpp/linea-3',
      'franjas/cpp/linea-4',
      'franjas/cpp/linea-5',
    ]);
    expect(apunta(punto, 'python')).toEqual(['franjas/python/linea-2']);
  });
});

describe('cuántas se quejan', () => {
  it('se cuentan según se quejan', () => {
    const valor = (configuracion: Configuracion, momentos: number): string | undefined =>
      motor.examinar(tras(configuracion, momentos), 'franjas')?.valor;
    expect([1, 2, 3, 4].map((momentos) => valor(CARTA, momentos))).toEqual([
      'Nadie se ha quejado',
      '3 quejas',
      '5 quejas',
      '7 quejas',
    ]);
    expect(valor(SELLO, 4)).toBe('2 quejas');
  });

  it('TypeScript sigue después de quejarse, y se dice', () => {
    const va = (configuracion: Configuracion, momentos: number): string | undefined =>
      motor.examinar(tras(configuracion, momentos), 'franjas/typescript')?.valor;
    expect([2, 3, 4].map((momentos) => va(CARTA, momentos))).toEqual([
      'Se ha quejado, y sigue',
      'Se ha quejado, y sigue',
      'Se ha parado al ejecutarla',
    ]);
    expect(va({ ...CARTA, empatan: false }, 4)).toBe('Ha llegado al final, con quejas');
    expect(va(SELLO, 4)).toBe('Ha llegado al final');
  });

  it('todas las franjas están siempre, aunque la función no esté escrita', () => {
    expect(motor.examinar(tras(CARTA, 0), 'franjas')?.partes).toEqual(
      LENGUAJES.map((lenguaje) => `franjas/${lenguaje}`),
    );
  });
});
