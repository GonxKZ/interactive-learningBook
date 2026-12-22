import { describe, expect, it } from 'vitest';
import type { Accion, Configuracion, Suceso } from './estado.ts';
import { motor } from './motor.ts';
import { describir, enMayuscula, narrar } from './palabras.ts';

const configuracion: Configuracion = {
  cuantas: 4,
  semilla: 5,
  clases: 4,
  bytesFrios: 0,
  barajados: false,
  primero: 'objetos',
  conMezcla: false,
  ritmo: 'fotograma',
  pasos: 3,
  bytesDeL1: 1024,
};
const de = (cambios: Partial<Configuracion> = {}) => motor.iniciar({ ...configuracion, ...cambios });

describe('lo que dice de cada acción', () => {
  const VISITA: Accion = { tipo: 'visita' };

  it('un fotograma entero o lo que queda de uno', () => {
    expect(describir({ tipo: 'fotograma' }, de())).toBe('Los 5 programas dan el fotograma 1');
    const aMedias = motor.reducir(de(), VISITA).estado;
    expect(describir({ tipo: 'fotograma' }, aMedias)).toBe('Termina el fotograma 1');
  });

  it('una visita nombra a quien se mueve', () => {
    expect(describir(VISITA, de())).toBe('El programa de objetos mueve la chispa 0');
    expect(describir(VISITA, motor.reducir(de({ primero: 'tabla' }), VISITA).estado)).toBe(
      'El de la tabla en C mueve el humo 1',
    );
    // En el ECS manda el sistema: el primero solo pasa por las que tienen ligereza.
    expect(describir(VISITA, de({ primero: 'ecs' }))).toBe('El sistema «amortiguar» pasa por la metralla 2');
  });

  it('mirar y contar con más o con menos partículas', () => {
    expect(describir({ tipo: 'mirar', programa: 'campos' }, de())).toBe(
      'Mirar la memoria que recorre el de los arrays por campo',
    );
    expect(describir({ tipo: 'duplicar' }, de())).toBe('Contar lo mismo con 128 partículas');
    expect(describir({ tipo: 'reducir' }, de())).toBe('Contar lo mismo con 32 partículas');
  });
});

describe('lo que cuenta de cada suceso', () => {
  const visita = (cambios: Partial<Extract<Suceso, { tipo: 'visita' }>>): Suceso => ({
    tipo: 'visita',
    programa: 'objetos',
    sistema: 'todo',
    particula: 3,
    clase: 'brasa',
    cambia: true,
    lineas: 4,
    deL2: 1,
    deMemoria: 1,
    ...cambios,
  });

  it.each([
    ['objetos', 'el programa sigue su puntero hasta el objeto'],
    ['mezcla', 'el programa sigue su puntero hasta el objeto'],
    ['tabla', 'busca esa posición en la tabla de funciones'],
    ['variante', 'el índice que dice qué clase guarda'],
    ['campos', 'este bucle solo recorre las brasas'],
  ] as const)('cómo llega %s a la partícula', (programa, dice) => {
    const { texto, piezas } = narrar(visita({ programa }));
    expect(texto).toMatch(/^Brasa 3: /u);
    expect(texto).toContain(dice);
    expect(piezas).toEqual([programa, 'pecera', 'particula-3']);
  });

  it.each([
    ['amortiguar', 'reduce el empujón que le llega'],
    ['caer', 'suma a la velocidad el peso y los empujones'],
    ['frenar', 'le quita velocidad'],
    ['mover', 'suma la velocidad a la posición'],
    ['rebotar', 'mira si se ha salido de la caja'],
  ] as const)('qué hace el sistema %s', (sistema, dice) => {
    expect(narrar(visita({ programa: 'ecs', sistema })).texto).toContain(`el sistema «${sistema}» ${dice}`);
  });

  it('de dónde han venido las líneas, sin nombrar los sitios de los que no ha venido ninguna', () => {
    expect(narrar(visita({})).texto).toContain(
      'Toca 4 líneas de caché: 2 ya en L1, 1 de L2 y 1 de la memoria.',
    );
    expect(narrar(visita({ lineas: 1, deL2: 0, deMemoria: 0 })).texto).toContain(
      'Toca 1 línea de caché: 1 ya en L1.',
    );
    expect(narrar(visita({ lineas: 2, deL2: 2, deMemoria: 0 })).texto).toContain('caché: 2 de L2.');
  });

  it('no señala a la partícula si no le ha cambiado nada', () => {
    expect(narrar(visita({ cambia: false })).piezas).toEqual(['objetos', 'pecera']);
  });

  it('un fotograma dice si los programas coinciden', () => {
    const fotograma = { tipo: 'fotograma', numero: 1200, cuantas: 1 } as const;
    expect(narrar({ ...fotograma, iguales: true })).toEqual({
      texto: 'Fotograma 1200: 1 partícula un paso más allá, con los mismos bits en todos los programas.',
      piezas: ['pecera'],
    });
    expect(narrar({ ...fotograma, iguales: false }).texto).toContain(
      'pero los programas no las dejan iguales',
    );
  });

  it('el recorrido compara con los demás', () => {
    const recorrido = {
      tipo: 'recorrido',
      programa: 'ecs',
      lineas: 10,
      bytes: 320,
      fallos: 1,
      otros: [
        { programa: 'objetos', lineas: 20 },
        { programa: 'campos', lineas: 8 },
      ],
    } as const;
    expect(narrar(recorrido).texto).toBe(
      'El ECS ha tocado 10 líneas de caché y ha usado, de media, 32 de los 64 bytes de cada una. ' +
        'Ha fallado en L1 1 vez. Líneas que han tocado los demás: el programa de objetos, 20; el de los arrays por campo, 8.',
    );
    expect(narrar({ ...recorrido, lineas: 0, bytes: 0 }).texto).toContain('0 de los 64 bytes');
  });

  it('cambiar de programa, o no poder', () => {
    const mirado = { tipo: 'mirado', programa: 'variante', lineas: 1, bytes: 1 } as const;
    expect(narrar({ ...mirado, aMedias: false }).texto).toBe(
      'Ahora ves la memoria que recorre el del variant: 1 línea y 1 byte usado. En la pecera no se ha movido nada.',
    );
    // Acabar el fotograma sí mueve las que faltaban.
    expect(narrar({ ...mirado, aMedias: true }).texto).toBe(
      'Ahora ves la memoria que recorre el del variant: 1 línea y 1 byte usado. ' +
        'Primero se ha acabado el fotograma que estaba a medias. El cambio de programa no mueve nada más.',
    );
    expect(narrar({ tipo: 'ya-se-mira', programa: 'ecs' }).texto).toBe('Ya estás viendo el ECS.');
    expect(narrar({ tipo: 'no-esta', programa: 'mezcla' }).texto).toContain(
      'En esta escena no está el que mezcla ECS y objetos.',
    );
  });

  it('la escala junta los programas que caben en el mismo nivel y calla los niveles vacíos', () => {
    const { texto, piezas } = narrar({
      tipo: 'poblacion',
      cuantas: 4096,
      programas: [
        { programa: 'objetos', lineas: 5000, nivel: 'L2' },
        { programa: 'campos', lineas: 16, nivel: 'L1d' },
        { programa: 'ecs', lineas: 32, nivel: 'L1d' },
      ],
    });
    expect(texto).toBe(
      'Con 4096 partículas, en un Zen 4. En L1 cabe lo que recorre el de los arrays por campo (1 KiB) y el ECS (2 KiB). ' +
        'En L2, lo que recorre el programa de objetos (312,5 KiB).',
    );
    expect(piezas).toEqual(['escala']);
    const fuera = narrar({
      tipo: 'poblacion',
      cuantas: 2 ** 20,
      programas: [
        { programa: 'objetos', lineas: 2 ** 20, nivel: 'memoria' },
        { programa: 'campos', lineas: 2 ** 18, nivel: 'L3' },
      ],
    });
    expect(fuera.texto).toContain('En L3, lo que recorre el de los arrays por campo (16 MiB).');
    expect(fuera.texto).toContain('No cabe en ninguna caché lo que recorre el programa de objetos (64 MiB).');
  });

  it('dice hasta dónde llega la escala', () => {
    expect(narrar({ tipo: 'sin-mas-poblacion', cuantas: 64 }).texto).toBe(
      'La cuenta se queda en 64 partículas. Se puede contar desde 64 hasta 2\u202F097\u202F152.',
    );
  });

  it('pone la mayúscula sin tocar lo demás', () => {
    expect(enMayuscula('el ECS')).toBe('El ECS');
    expect(enMayuscula('')).toBe('');
  });
});
