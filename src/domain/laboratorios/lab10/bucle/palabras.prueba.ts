import { describe, expect, it } from 'vitest';
import type { Accion, Configuracion, Estado, Suceso } from './estado.ts';
import { NIVELES } from './fisica.ts';
import { motor } from './motor.ts';
import { describir, enMilisegundos, narrar } from './palabras.ts';

const configuracion: Configuracion = {
  politica: 'fijo',
  nivel: 'cornisa',
  paso: 0.01,
  hercios: 50,
  costeDelPaso: 0,
  costeDeDibujar: 0,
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
const texto = (suceso: Suceso): string => narrar(suceso).texto;

const LEIDO: Extract<Suceso, { tipo: 'leido' }> = {
  tipo: 'leido',
  politica: 'fijo',
  numero: 3,
  lapso: 0.0167,
  recortado: 0,
  acumulador: 0.0234,
  caben: 2,
  paso: 0.01,
};
const PASO: Extract<Suceso, { tipo: 'paso' }> = {
  tipo: 'paso',
  politica: 'fijo',
  numero: 1200,
  dt: 0.01,
  acumulador: 0.0067,
  salta: false,
  enElAire: false,
};
const DIBUJADO: Extract<Suceso, { tipo: 'dibujado' }> = {
  tipo: 'dibujado',
  politica: 'fijo',
  numero: 4,
  alfa: 1,
  pasos: 1,
  total: 6,
  tarda: 16_667,
  visibleEn: 66_667,
};

describe('los milisegundos', () => {
  it.each([
    [0, '0 ms'],
    [-0, '0 ms'],
    [0.01, '10 ms'],
    [1 / 60, '16,7 ms'],
    [1.25, '1250 ms'],
    [1e-18, 'menos de 0,1 ms'],
    [-1e-18, 'menos de 0,1 ms'],
    [0.00005, '0,1 ms'],
    [-0.0167, '−16,7 ms'],
  ])('%d segundos se escriben «%s»', (segundos, escrito) => {
    expect(enMilisegundos(segundos)).toBe(escrito);
  });
});

describe('lo que va a hacer', () => {
  it('sigue el orden del bucle', () => {
    expect(describir(SEGUIR, tras(0))).toBe('Leer el reloj y empezar el fotograma 1');
    expect(describir(SEGUIR, tras(1))).toBe('Dibujar el fotograma 1');
    expect(describir(SEGUIR, tras(3))).toBe('Dar el paso 1');
    expect(describir(SEGUIR, tras(4))).toBe('Dar el paso 2');
  });

  it('nombra lo que puede hacer el lector', () => {
    expect(describir({ tipo: 'pulsar' }, tras(0))).toBe('Pulsar la tecla de saltar');
    expect(describir({ tipo: 'tiron', dura: 150_000 }, tras(0))).toBe('Entretener a la máquina 150 ms');
  });
});

describe('leer el reloj', () => {
  it('el primer fotograma no tiene tiempo que repartir', () => {
    expect(texto({ ...LEIDO, numero: 1, lapso: 0, acumulador: 0, caben: 0 })).toBe(
      'Fotograma 1: el reloj empieza a contar y todavía no ha pasado nada de tiempo.',
    );
  });

  it.each([
    [
      { politica: 'atado' as const },
      'desde el anterior han pasado 16,7 ms, pero este bucle no mira el reloj: va a dar un paso, como siempre.',
    ],
    [{ politica: 'variable' as const }, 'desde el anterior han pasado 16,7 ms, y eso va a durar el paso.'],
    [
      { politica: 'semifijo' as const, caben: 1 },
      'desde el anterior han pasado 16,7 ms, que se reparten en 1 trozo.',
    ],
    [{ politica: 'semifijo' as const }, 'desde el anterior han pasado 16,7 ms, que se reparten en 2 trozos.'],
    [
      {},
      'desde el anterior han pasado 16,7 ms. Con lo que quedaba, en el acumulador hay 23,4 ms: caben 2 pasos.',
    ],
    [
      { politica: 'interpolado' as const, acumulador: 0.0134, caben: 1 },
      'desde el anterior han pasado 16,7 ms. Con lo que quedaba, en el acumulador hay 13,4 ms: cabe 1 paso.',
    ],
    [
      { acumulador: 0.0067, caben: 0 },
      'desde el anterior han pasado 16,7 ms. Con lo que quedaba, en el acumulador hay 6,7 ms: no llega para un paso.',
    ],
  ])('%o', (cambios, dice) => {
    expect(texto({ ...LEIDO, ...cambios })).toBe(`Fotograma 3: ${dice}`);
  });

  it('si el redondeo se come el último paso, lo dice', () => {
    expect(texto({ ...LEIDO, acumulador: 0.01 - 1e-17, caben: 0 })).toContain(
      'hay 10 ms menos una pizca que se ha llevado el redondeo, y no llega para un paso.',
    );
    expect(texto({ ...LEIDO, acumulador: 0.03, caben: 2 })).toContain(
      'hay 30 ms menos una pizca que se ha llevado el redondeo, y caben 2 pasos.',
    );
  });

  it('si falta más, no le echa la culpa al redondeo', () => {
    // Se escribe «10 ms» y faltan cincuenta microsegundos de verdad.
    expect(texto({ ...LEIDO, acumulador: 0.00995, caben: 0 })).toContain('hay 10 ms: no llega para un paso.');
  });

  it('cuenta el tiempo que tira el tope', () => {
    expect(texto({ ...LEIDO, lapso: 0.05, recortado: 0.07, acumulador: 0.05, caben: 5 })).toMatch(
      / Eran 120 ms, más que el tope, y 70 ms se tiran: la partida no los va a vivir\.$/u,
    );
  });

  it('enseña la tira del tiempo, y la tecla, el teclado', () => {
    expect(narrar(LEIDO).piezas).toEqual(['tiempo']);
    expect(narrar({ tipo: 'tecla', numero: 2 })).toEqual({
      texto: 'El bucle ve que se ha pulsado la tecla de saltar. La usará el próximo paso.',
      piezas: ['teclado'],
    });
  });
});

describe('dar un paso', () => {
  it.each([
    [{}, 'Paso 1200, de 10 ms. En el acumulador quedan 6,7 ms.'],
    [{ politica: 'interpolado' as const }, 'Paso 1200, de 10 ms. En el acumulador quedan 6,7 ms.'],
    [{ politica: 'semifijo' as const }, 'Paso 1200, de 10 ms. En el acumulador quedan 6,7 ms.'],
    [{ politica: 'variable' as const }, 'Paso 1200, de 10 ms.'],
    [{ politica: 'atado' as const, salta: true }, 'Paso 1200, de 10 ms. Empieza un salto.'],
    [
      { politica: 'atado' as const, salta: true, enElAire: true },
      'Paso 1200, de 10 ms. Se había pulsado saltar, pero está en el aire y no hace nada.',
    ],
  ])('%o', (cambios, dice) => {
    expect(narrar({ ...PASO, ...cambios })).toEqual({ texto: dice, piezas: ['partida'] });
  });
});

describe('lo que toca el personaje', () => {
  const [muro] = NIVELES.muro;
  const contacto = (cual: Extract<Suceso, { tipo: 'contacto' }>['contacto']): string =>
    texto({ tipo: 'contacto', contacto: cual });

  it('el suelo, la cornisa y el lado de cada cosa', () => {
    expect(contacto({ tipo: 'aterriza', en: 'suelo' })).toBe('Toca el suelo.');
    expect(contacto({ tipo: 'aterriza', en: 'cornisa' })).toBe('Cae de pie en la cornisa.');
    expect(contacto({ tipo: 'aterriza', en: 'muro' })).toBe('Cae de pie en el muro.');
    expect(contacto({ tipo: 'choca', con: 'cornisa' })).toBe(
      'Se da con el lado de la cornisa y no puede avanzar.',
    );
    expect(contacto({ tipo: 'choca', con: 'muro' })).toBe('Se da con el lado del muro y no puede avanzar.');
  });

  it('y lo que atraviesa, con lo que mide y lo que ha avanzado', () => {
    if (muro === undefined) throw new Error('No hay muro');
    expect(contacto({ tipo: 'atraviesa', que: muro, recorrido: 0.8333 })).toBe(
      'Ha atravesado el muro. En este paso avanza 83 cm y el muro mide 30: antes del paso estaba delante y después, detrás, y nadie ha mirado lo que había en medio.',
    );
  });
});

describe('dibujar', () => {
  it.each([
    [{}, 'Se dibuja el paso 6'],
    [{ pasos: 0 }, 'Se dibuja otra vez el paso 6, porque este fotograma no ha dado ninguno'],
    [{ total: 0, pasos: 0 }, 'Se dibuja la salida'],
    [{ total: 0, pasos: 0, politica: 'interpolado' as const, alfa: 0.3 }, 'Se dibuja la salida'],
    [
      { politica: 'interpolado' as const, alfa: 0.333 },
      'Se dibuja un punto al 33 % del camino entre el paso 5 y el 6',
    ],
  ])('%o', (cambios, dice) => {
    expect(narrar({ ...DIBUJADO, ...cambios })).toEqual({
      texto: `${dice}. Se ve en la pantalla 16,7 ms después de leer el reloj.`,
      piezas: ['pantalla'],
    });
  });
});

describe('lo que hace el lector', () => {
  it('se cuenta igual', () => {
    expect(texto({ tipo: 'tiron', dura: 150_000 })).toBe('La máquina se entretiene 150 ms con otra cosa.');
    expect(texto({ tipo: 'tiron-pedido', dura: 150_000 })).toBe(
      'La próxima vez que dibuje, la máquina tardará 150 ms de más.',
    );
    expect(narrar({ tipo: 'pulsada', yaEstaba: false })).toEqual({
      texto: 'La tecla de saltar está pulsada. La usará el próximo paso.',
      piezas: ['teclado'],
    });
    expect(narrar({ tipo: 'pulsada', yaEstaba: true })).toEqual({
      texto: 'Ya había una pulsación esperando al próximo paso. Dos valen lo mismo que una.',
    });
  });
});
