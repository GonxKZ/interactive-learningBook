import { describe, expect, it } from 'vitest';
import type { PiezaViva } from '../../nucleo/motor.ts';
import { leerMesa, leerPiezas } from '../comun/_pruebas/lectura.ts';
import type { TipoDeValor } from '../comun/opcion.ts';
import { mesa } from './mesa.ts';
import { motor } from './motor.ts';
import type { Configuracion, Lista, Numero } from './tipos.ts';

const rust = (tipo: TipoDeValor): Lista => ({ lenguaje: 'rust', tipo });

const CASOS: readonly (readonly [Lista, readonly Numero[]])[] = [
  [{ lenguaje: 'c' }, [5, -7, 1000]],
  [{ lenguaje: 'cpp' }, [5, -7, 1000]],
  [{ lenguaje: 'java', guarda: 'cajas' }, [5, -7, 5, 1000, 1000]],
  [{ lenguaje: 'java', guarda: 'valores' }, [5, -7, 1000]],
  [rust('i32'), [5, -7, 1000]],
  [rust('&u8'), [5, 255]],
  [rust({ opcion: '&u8' }), [5, null, 255]],
  [rust({ opcion: 'u64' }), [5, null]],
  [rust({ opcion: { opcion: 'bool' } }), [1, null, 0]],
];

const dos = ([lista, numeros]: (typeof CASOS)[number]): Configuracion => ({
  listas: [lista],
  numeros,
  porPaso: 2,
  creados: 'en-orden',
  parejas: [[0, 1]],
});

describe('lo que lee el lector', () => {
  it('es lo que se revisó', async () => {
    await expect(leerMesa(mesa)).toMatchFileSnapshot('_pruebas/lectura.txt');
  });

  it('cada pieza dice qué es, cuánto vale y a dónde lleva', async () => {
    const hojas = CASOS.map((caso) => {
      let { estado } = motor.reducir(motor.iniciar(dos(caso)), { tipo: 'paso' });
      ({ estado } = motor.reducir(estado, { tipo: 'comparar', uno: 0, otro: 1 }));
      const examinar = (id: string): PiezaViva | null => motor.examinar(estado, id);
      const explicaciones = new Set<string>();
      const abrir = (id: string): void => {
        const pieza = examinar(id);
        if (pieza === null) return;
        explicaciones.add(`${pieza.nombre.replaceAll(/\d+/gu, 'N')}: ${pieza.explicacion}`);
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

describe('con mil números', () => {
  it('las líneas no los enumeran, pero cada uno se puede examinar', () => {
    const estado = motor.iniciar(dos([{ lenguaje: 'cpp' }, Array.from({ length: 65 }, () => 7)]));
    const [primera = ''] = motor.examinar(estado, 'cpp/arreglo')?.partes ?? [];
    expect(motor.examinar(estado, primera)).toMatchObject({
      partes: [],
      cifras: [
        { nombre: 'Leídos', valor: '0 de 16' },
        { nombre: 'Números', valor: Array.from({ length: 16 }, () => 7).join('; ') },
      ],
    });
    expect(motor.examinar(estado, 'cpp/elemento/0')).toMatchObject({ padre: primera, valor: '7' });
    const pocos = motor.iniciar(dos([{ lenguaje: 'cpp' }, Array.from({ length: 64 }, () => 7)]));
    expect(motor.examinar(pocos, primera)?.partes).toHaveLength(16);
  });
});

describe('las piezas que no existen', () => {
  it.each([
    'go',
    'cpp/hechas',
    'cpp/suelto/0',
    'cpp/elemento/9',
    'cpp/elemento/01',
    'cpp/elemento/0/algo',
    'cpp/arreglo/0',
    'cpp/nada',
    'cpp/nada/0',
    'java/suelto/0',
    'java/hecha/6',
    'java/hecha/1000',
    'java/elemento/-1',
  ])('%s', (id) => {
    const estado = motor.iniciar({
      ...dos([{ lenguaje: 'cpp' }, [5, 1000]]),
      listas: [{ lenguaje: 'cpp' }, { lenguaje: 'java', guarda: 'cajas' }],
    });
    expect(motor.examinar(estado, 'java/hecha/5')).not.toBeNull();
    expect(motor.examinar(estado, 'java/suelto/1')).not.toBeNull();
    expect(motor.examinar(estado, id)).toBeNull();
  });
});
