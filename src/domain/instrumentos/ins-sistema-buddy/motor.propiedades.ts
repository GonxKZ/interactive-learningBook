import { fc } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelBuddy } from './instrumento.ts';
import type { Accion, Configuracion, Encargo, Estado } from './instrumento.ts';

const { motor, escenarios } = mesaDelBuddy;

probarAccionesDelLector(
  mesaDelBuddy,
  fc.oneof(
    fc.record({ tipo: fc.constant('pedir' as const), kib: fc.integer({ min: -4, max: 80 }) }),
    fc.record({ tipo: fc.constant('pedir' as const), kib: fc.constantFrom(2.5, 4, 8, 16, 32) }),
    fc.record({
      tipo: fc.constant('liberar' as const),
      letra: fc.constantFrom('a', 'b', 'c', 'd', 'e', 'h', 'i', 'o', 'p', 'z'),
    }),
    fc.record({ tipo: fc.constant('seguir' as const) }),
  ),
);

const VACIO: Configuracion = { lleno: false, guion: [] };

/** Aplica las acciones y, después de cada una, deja que acabe lo que haya empezado. */
function hacer(configuracion: Configuracion, acciones: readonly Accion[]): Estado {
  let estado = motor.iniciar(configuracion);
  for (const accion of acciones) {
    estado = motor.reducir(estado, accion).estado;
    while (estado.tarea !== null) estado = motor.reducir(estado, { tipo: 'seguir' }).estado;
  }
  return estado;
}

const pedir = (kib: number): Encargo => ({ tipo: 'pedir', kib });
const liberar = (letra: string): Encargo => ({ tipo: 'liberar', letra });

/** El terreno en KiB, como se dibuja a lápiz: dónde empieza cada bloque, cuánto mide y de quién es. */
const terreno = ({ bloques }: Estado): readonly string[] =>
  bloques.map(({ inicio, orden, dueno }) => `${inicio * 4}+${2 ** orden * 4}${dueno?.letra ?? ''}`);

describe('el sistema buddy', () => {
  it('parte hasta llegar al tamaño y deja libres las segundas mitades', () => {
    expect(terreno(hacer(VACIO, [pedir(5)]))).toEqual(['0+8a', '8+8', '16+16', '32+32']);
  });

  it('da un paso por cada corte', () => {
    const textos: string[] = [];
    let estado = motor.reducir(motor.iniciar(VACIO), pedir(5)).estado;
    while (estado.tarea !== null) {
      const paso = motor.reducir(estado, { tipo: 'seguir' });
      textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
      ({ estado } = paso);
    }
    expect(textos).toEqual([
      'El bloque de 64 KiB se parte en dos de 32. El que empieza en el KiB 32 se queda libre.',
      'El bloque de 32 KiB se parte en dos de 16. El que empieza en el KiB 16 se queda libre.',
      'El bloque de 16 KiB se parte en dos de 8. El que empieza en el KiB 8 se queda libre.',
      '`a` se lleva los 8 KiB que empiezan en el KiB 0. Había pedido 5, y 3 se pierden dentro.',
    ]);
  });

  it('resuelve el ejercicio de lápiz del capítulo', () => {
    const lleno = [pedir(5), pedir(12), pedir(3), pedir(20)];
    expect(terreno(hacer(VACIO, lleno))).toEqual(['0+8a', '8+4c', '12+4', '16+16b', '32+32d']);
    const despues = hacer(VACIO, [...lleno, liberar('b'), liberar('a')]);
    expect(terreno(despues)).toEqual(['0+8', '8+4c', '12+4', '16+16', '32+32d']);
    expect(hacer(VACIO, [...lleno, liberar('b'), liberar('a'), pedir(20)]).sinServir).toBe(1);
    expect(terreno(hacer(VACIO, [...lleno, liberar('b'), liberar('a'), liberar('c')]))).toEqual([
      '0+32',
      '32+32d',
    ]);
  });

  it('hace lo mismo que el programa del capítulo con cuatro bloques de 16 KiB', () => {
    const cuatro = [pedir(16), pedir(16), pedir(16), pedir(16), liberar('b'), liberar('c')];
    expect(hacer(VACIO, [...cuatro, pedir(32)]).sinServir).toBe(1);
    expect(terreno(hacer(VACIO, [...cuatro, liberar('d'), pedir(32)]))).toEqual(['0+16a', '16+16', '32+32e']);
  });

  it('no junta dos vecinos que no son pareja', () => {
    const vecinos = hacer({ lleno: true, guion: [] }, [liberar('b'), liberar('c')]);
    expect(terreno(vecinos).slice(0, 4)).toEqual(['0+4a', '4+4', '8+4', '12+4d']);
    const suPareja = hacer({ lleno: true, guion: [] }, [liberar('c'), liberar('d')]);
    expect(terreno(suPareja).slice(0, 3)).toEqual(['0+4a', '4+4b', '8+8']);
  });

  it('se puede dejar libre medio terreno sin que quepan 8 KiB, que es el reto de la primera escena', () => {
    const uno = ['a', 'c', 'e', 'g', 'i', 'k', 'm', 'o'].map(liberar);
    const estado = hacer({ lleno: true, guion: [] }, uno);
    expect(estado.bloques.filter(({ dueno }) => dueno === null)).toHaveLength(8);
    expect(hacer({ lleno: true, guion: [] }, [...uno, pedir(8)]).sinServir).toBe(1);
  });

  it('no deja hacer otra cosa mientras está partiendo', () => {
    const aMedias = motor.reducir(motor.iniciar(VACIO), pedir(4)).estado;
    for (const accion of [pedir(4), liberar('a')]) {
      const { estado, sucesos } = motor.reducir(aMedias, accion);
      expect(estado).toBe(aMedias);
      expect(sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([
        'Antes hay que terminar lo que está a medias: buscarle sitio a `a`.',
      ]);
    }
  });

  it('explica lo que no puede hacer y deja el terreno como estaba', () => {
    const inicial = motor.iniciar(VACIO);
    const respuestas = [pedir(0), pedir(2.5), pedir(65), liberar('z'), { tipo: 'seguir' } as const].map(
      (accion) => {
        const { estado, sucesos } = motor.reducir(inicial, accion);
        expect(estado).toBe(inicial);
        return sucesos.map((suceso) => motor.narrar(suceso).texto).join(' ');
      },
    );
    expect(respuestas).toEqual([
      'Aquí se piden KiB enteros, de 1 a 64.',
      'Aquí se piden KiB enteros, de 1 a 64.',
      'Aquí se piden KiB enteros, de 1 a 64.',
      'No hay ningún bloque que se llame `z`.',
      'No hay nada a medias.',
    ]);
  });

  it('abandona el guion cuando el lector hace otra cosa, y lo sigue si hace lo mismo', () => {
    const inicial = motor.iniciar({ lleno: true, guion: [liberar('b'), liberar('c')] });
    expect(motor.reducir(inicial, liberar('b')).estado.guion).toEqual([liberar('c')]);
    expect(motor.reducir(inicial, liberar('a')).estado.guion).toEqual([]);
    expect(motor.reducir(inicial, liberar('z')).estado.guion).toHaveLength(2);
  });

  it('examina la pareja de cada bloque', () => {
    const estado = hacer(VACIO, [pedir(5)]);
    const bloque = motor.examinar(estado, 'bloque-0-1');
    expect(bloque?.nombre).toBe('KiB 0 a 8');
    expect(bloque?.valor).toBe('`a`, que pidió 5 KiB');
    const libre = motor.examinar(estado, 'bloque-2-1');
    expect(libre?.relaciones).toEqual([
      {
        tipo: 'espera',
        hacia: 'bloque-0-1',
        explicacion: 'Es su pareja. Cuando quede libre se juntarán en un bloque de 16 KiB.',
      },
    ]);
    expect(motor.examinar(estado, 'bloque-2-1')?.cifras?.map(({ nombre, valor }) => [nombre, valor])).toEqual(
      [
        ['Empieza en', '8 KiB, 001000 en binario'],
        ['Su pareja', '0 KiB, 000000 en binario'],
      ],
    );
    expect(motor.examinar(estado, 'orden-1')?.valor).toBe('1 bloque');
    expect(motor.examinar(estado, 'orden-0')?.valor).toBe('ninguno');
    expect(motor.examinar(estado, 'bloque-0-4')).toBeNull();
    expect(motor.examinar(estado, 'orden-9')).toBeNull();
  });
});

describe('las escenas', () => {
  it('son las que citan los capítulos', () => {
    expect(escenarios.map(({ id }) => id)).toEqual([
      'vecinos-que-no-son-pareja',
      'partir-y-juntar',
      'con-su-pareja-o-con-el-vecino',
      'libre',
    ]);
  });
});
