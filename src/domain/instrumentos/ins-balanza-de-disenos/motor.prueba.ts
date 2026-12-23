import { describe, expect, it } from 'vitest';
import { DECISIONES, LENGUAJES, NOMBRE_DE_CRITERIO, TODAS } from './disenos.ts';
import type { Criterio, IdDecision, IdLenguaje } from './disenos.ts';
import { contar, enumerar, motor, resolver } from './motor.ts';
import type { Accion, Estado } from './motor.ts';

const HOARE: readonly Criterio[] = [
  'seguridad',
  'sencillez',
  'legibilidad',
  'codigo',
  'crecer',
  'comodidad',
  'implementacion',
];
const RITCHIE: readonly Criterio[] = [
  'implementacion',
  'codigo',
  'sencillez',
  'crecer',
  'seguridad',
  'comodidad',
  'legibilidad',
];

const mesa = (orden: readonly Criterio[] = HOARE): Estado => motor.iniciar({ orden, guion: [] });
const TODAS_PESADAS: readonly Accion[] = TODAS.map((cual) => ({ tipo: 'pesa', cual }));

const hacer = (estado: Estado, ...acciones: readonly Accion[]) => {
  let ahora = estado;
  const textos: string[] = [];
  for (const accion of acciones) {
    const paso = motor.reducir(ahora, accion);
    textos.push(...paso.sucesos.map((suceso) => motor.narrar(suceso).texto));
    ahora = paso.estado;
  }
  return { estado: ahora, textos };
};

/** Lo que obliga cada lenguaje: el criterio de la salida que tomó tiene que ir antes que el de la otra. */
function obliga(con: IdLenguaje): readonly (readonly [Criterio, Criterio])[] {
  return TODAS.flatMap((cual) => {
    const { opciones, toma } = DECISIONES[cual];
    const suya = toma[con];
    if (typeof suya !== 'string') return [];
    return [[opciones[suya].favorece, opciones[suya === 'una' ? 'otra' : 'una'].favorece] as const];
  });
}

/** Un orden que las cumple todas, o nulo si dan una vuelta. */
function ordenPosible(con: IdLenguaje): readonly Criterio[] | null {
  const quedan = new Set(HOARE);
  const orden: Criterio[] = [];
  while (quedan.size > 0) {
    const libre = [...quedan].find(
      (uno) => !obliga(con).some(([antes, luego]) => luego === uno && quedan.has(antes)),
    );
    if (libre === undefined) return null;
    quedan.delete(libre);
    orden.push(libre);
  }
  return orden;
}

describe('los datos', () => {
  it.each(TODAS)('en %s, las dos salidas ayudan a criterios distintos', (cual) => {
    const { una, otra } = DECISIONES[cual].opciones;
    expect(una.favorece).not.toBe(otra.favorece);
  });

  it('todos los criterios hacen falta en alguna decisión', () => {
    const usados = TODAS.flatMap((cual) =>
      Object.values(DECISIONES[cual].opciones).map(({ favorece }) => favorece),
    );
    expect(new Set(usados)).toEqual(new Set(Object.keys(NOMBRE_DE_CRITERIO)));
  });

  it.each(LENGUAJES)('hay un orden que da todas las decisiones de %s', (con) => {
    const orden = ordenPosible(con);
    expect(orden).not.toBeNull();
    const { estado } = hacer(mesa(orden ?? []), ...TODAS_PESADAS);
    expect(contar(estado.resueltas, con).distintas).toEqual([]);
  });
});

describe('decidir', () => {
  it.each<[IdDecision, string, Criterio]>([
    ['indices', 'una', 'seguridad'],
    ['bloques', 'otra', 'seguridad'],
    ['asignar', 'otra', 'legibilidad'],
    ['tamano', 'una', 'seguridad'],
    ['salida', 'otra', 'seguridad'],
    ['operadores', 'otra', 'sencillez'],
    ['interrumpir', 'una', 'sencillez'],
  ])('%s, con la seguridad primero', (cual, sale, por) => {
    expect(resolver(HOARE, cual)).toEqual({ cual, sale, por });
  });

  it('con la seguridad primero sale Pascal, y no C', () => {
    const { estado } = hacer(mesa(), ...TODAS_PESADAS);
    expect(contar(estado.resueltas, 'pascal')).toMatchObject({ distintas: [], aparte: ['interrumpir'] });
    expect(contar(estado.resueltas, 'c').iguales).toEqual(['bloques', 'operadores']);
  });

  it('una decisión no se toma dos veces', () => {
    const { estado, textos } = hacer(
      mesa(),
      { tipo: 'pesa', cual: 'indices' },
      { tipo: 'pesa', cual: 'indices' },
    );
    expect(estado.resueltas).toHaveLength(1);
    expect(textos.at(-1)).toMatch(/Ya está decidido/);
  });
});

describe('subir un criterio', () => {
  it('solo cambia algo cuando adelanta al que le llevaba la contraria', () => {
    const sube: Accion = { tipo: 'sube', criterio: 'seguridad' };
    const { textos, estado } = hacer(mesa(RITCHIE), ...TODAS_PESADAS, sube, sube, sube, sube, sube);
    expect(textos.slice(TODAS.length)).toEqual([
      'Sube al cuarto puesto «que los errores se detecten». Sale otra cosa en el tamaño de un array y el permiso para saltarse los tipos.',
      'Sube al tercer puesto «que los errores se detecten». No cambia ninguna decisión.',
      'Sube al segundo puesto «que los errores se detecten». Sale otra cosa en los índices de un array.',
      'Sube al primer puesto «que los errores se detecten». No cambia ninguna decisión.',
      'Ya está el primero «que los errores se detecten».',
    ]);
    expect(contar(estado.resueltas, 'c')).toMatchObject({
      distintas: ['indices', 'salida'],
      aparte: ['tamano'],
    });
  });
});

describe('comparar', () => {
  it('cuenta aparte las que un lenguaje resuelve de otra manera', () => {
    const { textos, estado } = hacer(mesa(), ...TODAS_PESADAS, { tipo: 'compara', con: 'java' });
    expect(textos.at(-1)).toBe('Lo que ha salido coincide con Java en 3 de 5.');
    expect(motor.examinar(estado, 'parecido')?.explicacion).toBe(
      'Se separa en el signo de asignar y el tamaño de un array. En el permiso para saltarse los tipos y la lectura interrumpida no toma ninguna de las dos salidas.',
    );
    expect(motor.examinar(estado, 'decisiones/salida')?.explicacion).toContain('Java va por otro lado');
    expect(motor.examinar(estado, 'decisiones/asignar')?.valor).toBe('se escribe «:=», al revés que en Java');
  });

  it('dos veces seguidas con el mismo no hace nada', () => {
    const { textos } = hacer(mesa(), { tipo: 'compara', con: 'c' }, { tipo: 'compara', con: 'c' });
    expect(textos.at(-1)).toBe('Ya se está comparando con C.');
  });
});

describe('las piezas', () => {
  it('cada una dice algo, y las que no existen no', () => {
    const { estado } = hacer(mesa(), { tipo: 'pesa', cual: 'indices' });
    expect(motor.examinar(estado, 'criterios/seguridad')?.valor).toBe('primer puesto, decide 1');
    expect(motor.examinar(estado, 'decisiones/indices/una')?.valor).toBe('sale esta');
    expect(motor.examinar(estado, 'decisiones/indices/otra')?.valor).toBe('se queda fuera');
    expect(motor.examinar(estado, 'decisiones/bloques/una')?.valor).toBe('por decidir');
    for (const id of ['nada', 'criterios/nada', 'decisiones/nada', 'decisiones/indices/nada'])
      expect(motor.examinar(estado, id)).toBeNull();
  });

  it('enumera', () => {
    expect(enumerar([])).toBe('');
    expect(enumerar(['a'])).toBe('a');
    expect(enumerar(['a', 'b', 'c'])).toBe('a, b y c');
  });
});

describe('los invariantes', () => {
  const { estado } = hacer(mesa(), ...TODAS_PESADAS);
  const cumple = (otro: Estado): readonly boolean[] =>
    motor.invariantes.map(({ seCumple }) => seCumple(otro));

  it('se cumplen, y notan un estado estropeado', () => {
    expect(cumple(estado)).toEqual([true, true]);
    expect(cumple({ ...estado, orden: estado.orden.toReversed() })).toEqual([false, true]);
    expect(cumple({ ...estado, resueltas: [...estado.resueltas, ...estado.resueltas] })).toEqual([
      true,
      false,
    ]);
  });
});
