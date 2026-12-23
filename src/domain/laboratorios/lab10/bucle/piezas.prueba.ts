import { describe, expect, it } from 'vitest';
import type { PiezaViva } from '../../nucleo/motor.ts';
import type { Accion, Configuracion, Estado } from './estado.ts';
import { motor } from './motor.ts';
import { examinar, piezas } from './piezas.ts';

const configuracion: Configuracion = {
  politica: 'fijo',
  nivel: 'cornisa',
  paso: 0.01,
  hercios: 40,
  costeDelPaso: 200,
  costeDeDibujar: 3000,
  tope: null,
  tirones: [],
  teclas: [],
  hasta: 500_000,
};
const SEGUIR: Accion = { tipo: 'seguir' };
const tras = (cuantas: number, cambios: Partial<Configuracion> = {}): Estado =>
  Array.from({ length: cuantas }).reduce<Estado>(
    (estado) => motor.reducir(estado, SEGUIR).estado,
    motor.iniciar({ ...configuracion, ...cambios }),
  );

const ver = (estado: Estado, id: string): PiezaViva => {
  const pieza = examinar(estado, id);
  if (pieza === null) throw new Error(`No hay ninguna pieza «${id}»`);
  return pieza;
};
const cifraDe = ({ cifras = [] }: PiezaViva, nombre: string): string | undefined =>
  cifras.find((una) => una.nombre === nombre)?.valor;
const relaciones = ({ relaciones: suyas }: PiezaViva): readonly string[] =>
  suyas.map(({ tipo, hacia }) => `${tipo} ${hacia}`);

describe('lo que se puede señalar', () => {
  it('arriba, siempre lo mismo', () => {
    expect(piezas()).toEqual(['maquina', 'acumulador', 'partida', 'pantalla', 'teclado', 'tiempo', 'nivel']);
  });

  it.each([
    'fotograma-0',
    'fotograma-01',
    'fotograma-9',
    'paso-9',
    'paso-',
    'muro',
    'nadie',
    'xpaso-1',
    'paso-1x',
    '',
  ])('«%s» no existe', (id) => {
    expect(examinar(tras(5), id)).toBeNull();
  });
});

describe('la máquina', () => {
  it('dice la hora y lo que va a hacer', () => {
    expect(ver(tras(0), 'maquina').valor).toBe('0 ms, va a leer el reloj');
    expect(ver(tras(3), 'maquina').valor).toBe('25 ms, va a dar un paso');
    expect(ver(tras(5), 'maquina').valor).toBe('25,4 ms, va a dibujar');
  });

  it('cuenta lo que cuesta cada cosa y a quién manda', () => {
    const maquina = ver(tras(0), 'maquina');
    expect(cifraDe(maquina, 'Imágenes por segundo')).toBe('40');
    expect(cifraDe(maquina, 'Lo que tarda en dar un paso')).toBe('0,2 ms');
    expect(cifraDe(maquina, 'Lo que tarda en dibujar')).toBe('3 ms');
    expect(relaciones(maquina)).toEqual(['controla partida', 'alimenta pantalla']);
  });

  it('cada bucle se explica con lo suyo', () => {
    const explicar = (politica: Configuracion['politica']) =>
      ver(tras(0, { politica }), 'maquina').explicacion;
    expect(explicar('atado')).toContain('sin mirar cuánto tiempo ha pasado');
    expect(explicar('variable')).toContain('tan largo como el tiempo que ha pasado');
    expect(explicar('semifijo')).toContain('el último dura lo que sobre');
    expect(explicar('fijo')).toContain('Echa en el acumulador');
    expect(explicar('interpolado')).toContain('entre los dos últimos');
  });
});

describe('el acumulador', () => {
  it('dice cuánto tiene y cuántos pasos caben', () => {
    const acumulador = ver(tras(3), 'acumulador');
    expect(acumulador.valor).toBe('25 ms');
    expect(cifraDe(acumulador, 'Lo que dura un paso')).toBe('10 ms');
    expect(cifraDe(acumulador, 'Pasos que caben')).toBe('2,50');
    expect(cifraDe(acumulador, 'Tope por fotograma')).toBe('ninguno');
    expect(acumulador.explicacion).toContain('nunca se tira lo que sobra');
    expect(relaciones(acumulador)).toEqual(['alimenta partida']);
  });

  it('en los bucles que no guardan nada, lo dice', () => {
    const variable = ver(tras(3, { politica: 'variable', tope: 0.25 }), 'acumulador');
    expect(variable.explicacion).toContain('no guarda tiempo de un fotograma para otro');
    expect(variable.cifras?.map(({ nombre, valor }) => `${nombre}: ${valor}`)).toEqual([
      'Tope por fotograma: 250 ms',
    ]);
    const semifijo = ver(tras(3, { politica: 'semifijo' }), 'acumulador');
    expect(cifraDe(semifijo, 'Lo que dura un paso')).toBe('10 ms');
    expect(cifraDe(semifijo, 'Pasos que caben')).toBeUndefined();
  });
});

describe('la partida', () => {
  it('antes del primer paso está en la salida', () => {
    const partida = ver(tras(0), 'partida');
    expect(partida.valor).toBe('0 pasos, 0 ms');
    expect(cifraDe(partida, 'Tiene algo debajo')).toBe('sí');
    expect(partida.relaciones).toEqual([]);
  });

  it('después, como la dejó el último', () => {
    const saltando = tras(5, { teclas: [0] });
    const partida = ver(saltando, 'partida');
    expect(partida.valor).toBe('2 pasos, 20 ms');
    expect(cifraDe(partida, 'x')).toBe('0,100 m');
    expect(cifraDe(partida, 'y')).toBe('0,154 m');
    expect(cifraDe(partida, 'Velocidad vertical')).toBe('7,60 m/s');
    expect(cifraDe(partida, 'Tiene algo debajo')).toBe('no');
    expect(relaciones(partida)).toEqual(['equivale paso-2']);
  });
});

describe('la pantalla', () => {
  it('está negra hasta el primer dibujo', () => {
    expect(ver(tras(1), 'pantalla')).toMatchObject({ valor: 'Todavía negra', relaciones: [] });
  });

  it('enseña el último fotograma acabado, aunque haya otro empezado', () => {
    // El segundo lee 25 ms, da dos pasos de 10 y guarda 5.
    const estado = tras(6, { politica: 'interpolado' });
    const pantalla = ver(estado, 'pantalla');
    expect(pantalla.valor).toBe('Fotograma 2: x 0,075 m, y 0,000 m');
    expect(pantalla.explicacion).toBe(
      'Enseña la partida en el instante 15 ms. Cuando se leyó el reloj, marcaba 25 ms.',
    );
    expect(cifraDe(pantalla, 'Va por detrás del reloj')).toBe('10 ms');
    expect(cifraDe(pantalla, 'Peso del último paso')).toBe('50 %');
    expect(cifraDe(pantalla, 'Se ve a los')).toBe('50 ms');
    expect(relaciones(pantalla)).toEqual(['copia fotograma-2']);
    expect(ver(tras(7, { politica: 'interpolado' }), 'pantalla')).toEqual(pantalla);
  });
});

it('atado a una pantalla rápida, la partida va por delante del reloj', () => {
  const pantalla = ver(tras(12, { politica: 'atado', paso: 1 / 60, hercios: 144 }), 'pantalla');
  expect(cifraDe(pantalla, 'Va por delante del reloj')).toMatch(/^\d/u);
  expect(cifraDe(pantalla, 'Va por detrás del reloj')).toBeUndefined();
});

it('si solo los separa el redondeo, van a la vez', () => {
  // A 10 imágenes por segundo, los veinte primeros pasos suman 3e-17 segundos más de lo que marca el reloj.
  const pantalla = ver(tras(26, { nivel: 'llano', hercios: 10 }), 'pantalla');
  expect(cifraDe(pantalla, 'Va por detrás del reloj')).toBe('0 ms');
});

describe('la tecla de saltar', () => {
  it('cuenta las que faltan y la próxima', () => {
    const teclado = ver(tras(0, { teclas: [30_000, 60_000] }), 'teclado');
    expect(teclado.valor).toBe('Sin pulsar');
    expect(cifraDe(teclado, 'Pulsaciones que faltan')).toBe('2');
    expect(cifraDe(teclado, 'La próxima')).toBe('a los 30 ms');
    expect(relaciones(teclado)).toEqual(['controla partida']);
  });

  it('leída, espera a un paso', () => {
    const teclado = ver(tras(3, { teclas: [10_000] }), 'teclado');
    expect(teclado.valor).toBe('Pulsada, esperando a un paso');
    expect(cifraDe(teclado, 'Pulsaciones que faltan')).toBe('0');
    expect(cifraDe(teclado, 'La próxima')).toBeUndefined();
  });
});

describe('la tira del tiempo', () => {
  const estado = tras(7);

  it('tiene un fotograma detrás de otro', () => {
    const tiempo = ver(estado, 'tiempo');
    expect(tiempo.valor).toBe('3 fotogramas');
    expect(tiempo.partes).toEqual(['fotograma-1', 'fotograma-2', 'fotograma-3']);
    expect(tiempo.explicacion).toContain('Una pantalla de 40 Hz cambia la imagen cada 25 ms.');
  });

  it('cada uno lleva sus pasos y el tiempo que cuenta', () => {
    const segundo = ver(estado, 'fotograma-2');
    expect(segundo).toMatchObject({ padre: 'tiempo', valor: '2 pasos', partes: ['paso-1', 'paso-2'] });
    expect(segundo.explicacion).toBe(
      'Leyó el reloj a los 25 ms, 25 ms después que el anterior. Sus pasos suman 20 ms de partida.',
    );
    expect(cifraDe(segundo, 'Tiempo que se cree')).toBe('25 ms');
    expect(cifraDe(segundo, 'Tiempo que tira')).toBeUndefined();
    expect(cifraDe(segundo, 'Se ve a los')).toBe('50 ms');
    expect(relaciones(segundo)).toEqual(['necesita fotograma-1']);
    expect(ver(estado, 'fotograma-1').relaciones).toEqual([]);
  });

  it('el que está a medias, sin dibujar', () => {
    const tercero = ver(estado, 'fotograma-3');
    expect(tercero.valor).toBe('0 pasos, sin dibujar');
    expect(cifraDe(tercero, 'Se ve a los')).toBeUndefined();
  });

  it('el que se pasa del tope dice lo que tira', () => {
    const conTiron = tras(3, { tope: 0.05, tirones: [{ desde: 0, dura: 100_000 }] });
    const segundo = ver(conTiron, 'fotograma-2');
    expect(cifraDe(segundo, 'Tiempo que se cree')).toBe('50 ms');
    expect(cifraDe(segundo, 'Tiempo que tira')).toBe('75 ms');
  });
});

describe('un paso', () => {
  it('sabe de qué fotograma es, dónde deja al personaje y de cuál sigue', () => {
    const estado = tras(5, { teclas: [0] });
    const primero = ver(estado, 'paso-1');
    expect(primero).toMatchObject({ padre: 'fotograma-2', valor: '10 ms', relaciones: [] });
    expect(primero.explicacion).toBe('Mueve la partida 10 ms, y tenía una pulsación de saltar esperándolo.');
    expect(cifraDe(primero, 'y al acabar')).toBe('0,078 m');
    const segundo = ver(estado, 'paso-2');
    expect(segundo.explicacion).toBe('Mueve la partida 10 ms.');
    expect(cifraDe(segundo, 'x al acabar')).toBe('0,100 m');
    expect(cifraDe(segundo, 'Velocidad vertical')).toBe('7,60 m/s');
    expect(relaciones(segundo)).toEqual(['necesita paso-1']);
  });
});

describe('el escenario', () => {
  it('tiene lo que tenga el nivel', () => {
    expect(ver(tras(0), 'nivel')).toMatchObject({ valor: 'Suelo y la cornisa', partes: ['cornisa'] });
    expect(ver(tras(0, { nivel: 'muro' }), 'nivel')).toMatchObject({
      valor: 'Suelo y el muro',
      partes: ['muro'],
    });
    expect(ver(tras(0, { nivel: 'llano' }), 'nivel')).toMatchObject({ valor: 'Suelo llano', partes: [] });
  });

  it('y cada cosa, sus medidas', () => {
    const cornisa = ver(tras(0), 'cornisa');
    expect(cornisa).toMatchObject({
      padre: 'nivel',
      nombre: 'La cornisa',
      valor: '3,0 m de ancho y 1,5 m de alto',
    });
    expect(cornisa.explicacion).toContain('1,6 metros');
    expect(cifraDe(cornisa, 'Empieza en x')).toBe('2,5 m');
    expect(cifraDe(cornisa, 'Acaba en x')).toBe('5,5 m');
    const muro = ver(tras(0, { nivel: 'muro' }), 'muro');
    expect(muro).toMatchObject({ nombre: 'El muro', valor: '0,3 m de ancho y 3,0 m de alto' });
    expect(muro.explicacion).toContain('más largo que el muro');
  });
});
