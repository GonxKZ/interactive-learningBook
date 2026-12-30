import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { mesaDeLosSubgrupos } from './instrumento.ts';
import { distanciasDe, motor, recogidos } from './motor.ts';
import type { Ancho, Configuracion, Estado } from './motor.ts';

const RTX: Configuracion = { ancho: 32, pregunta: false };
const RADEON: Configuracion = { ancho: 64, pregunta: false };
const CPU: Configuracion = { ancho: 4, pregunta: false };

function tras(configuracion: Configuracion, pasos = Infinity): Estado {
  let estado = motor.iniciar(configuracion);
  for (let i = 0; i < pasos; i += 1) {
    const accion = motor.siguiente(estado);
    if (accion === null) break;
    ({ estado } = motor.reducir(estado, accion));
  }
  return estado;
}

const llevan = ({ hilos }: Estado): readonly number[] => hilos.map(({ lleva }) => lleva.length);

const explicar = (estado: Estado, id: string): string => motor.examinar(estado, id)?.explicacion ?? '';

describe('el bucle', () => {
  it('va de 16 a 1 si no pregunta, y desde la mitad del subgrupo si pregunta', () => {
    expect(distanciasDe(RADEON)).toEqual([16, 8, 4, 2, 1]);
    expect(distanciasDe({ ...RADEON, pregunta: true })).toEqual([32, 16, 8, 4, 2, 1]);
    expect(distanciasDe({ ...CPU, pregunta: true })).toEqual([2, 1]);
  });

  it('en cada vuelta todos doblan lo que llevan, y el primero va recogiendo', () => {
    expect(new Set(llevan(tras(RTX, 1)))).toEqual(new Set([2]));
    expect(new Set(llevan(tras(RTX, 5)))).toEqual(new Set([32]));
    expect(recogidos(tras(RADEON, 2)).toSorted((a, b) => a - b)).toEqual([0, 8, 16, 24]);
  });

  it('con subgrupos de 4 las tres primeras vueltas no traen nada', () => {
    expect(new Set(llevan(tras(CPU, 3)))).toEqual(new Set([1]));
    expect(new Set(llevan(tras(CPU, 5)))).toEqual(new Set([4]));
    expect(tras(CPU, 3).hilos.every(({ pide }) => pide === null)).toBe(true);
  });
});

describe('el total', () => {
  // Lo que ha salido al ejecutar la página: 65536, 32768 y 65536 con el bucle fijo.
  it.each<[Ancho, boolean, number]>([
    [32, false, 64],
    [64, false, 32],
    [4, false, 64],
    [8, false, 64],
    [16, false, 64],
    [32, true, 64],
    [64, true, 64],
    [4, true, 64],
  ])('con subgrupos de %i, y pregunta: %s, llegan %i', (ancho, pregunta, llegan) => {
    expect(tras({ ancho, pregunta }).total).toHaveLength(llegan);
  });

  it('las dos GPU acaban con los mismos números en cada hilo, y a la Radeon le faltan los 32 últimos', () => {
    expect(tras(RADEON, 5).hilos).toEqual(tras(RTX, 5).hilos);
    expect(tras(RADEON).total?.every((numero) => numero < 32)).toBe(true);
  });

  it('dice lo que saldría en la página del capítulo', () => {
    expect(motor.examinar(tras(RADEON), 'total')).toMatchObject({
      valor: '32 de 64',
      explicacion: 'Faltan 32. Los tiene un hilo que no es el primero, y el programa no le pregunta.',
      cifras: [{ nombre: 'Con los 65\u202f536 unos de la página', valor: '32\u202f768' }],
    });
    expect(motor.examinar(tras(RADEON, 5), 'total')).toMatchObject({ valor: 'sin sumar' });
    expect(explicar(tras(RTX), 'total')).toBe('Están los números de todos los hilos.');
    expect(explicar(tras(RTX, 0), 'total')).toBe(
      'Lo suman los primeros de cada subgrupo cuando acaba el bucle.',
    );
  });
});

describe('lo que se cuenta', () => {
  it('de un hilo, a quién le ha pedido y qué ha pasado con lo suyo', () => {
    expect(explicar(tras(RTX, 0), 'hilo-33')).toBe('Es el 1 de su subgrupo. Todavía no ha pedido nada.');
    expect(explicar(tras(RTX, 1), 'hilo-33')).toBe(
      'Es el 1 de su subgrupo. Ha sumado lo que llevaba el hilo 49.',
    );
    expect(explicar(tras(CPU, 1), 'hilo-5')).toBe(
      'Es el 1 de su subgrupo. Ha pedido lo que lleva el 17, que no existe. Puede recibir cualquier cosa, y aquí ha sido un cero.',
    );
    expect(explicar(tras(RADEON), 'hilo-0')).toBe('Es el 0 de su subgrupo. Ha añadido al total 32 números.');
    expect(explicar(tras(RADEON), 'hilo-1')).toContain('lo ha recogido el primero');
    expect(explicar(tras(RADEON), 'hilo-32')).toContain('no ha llegado al total');
  });

  it('de un hilo, la relación con el que le ha dado lo suyo, mientras dura el bucle', () => {
    expect(motor.examinar(tras(RTX, 1), 'hilo-0')?.relaciones).toMatchObject([
      { tipo: 'necesita', hacia: 'hilo-16' },
    ]);
    expect(motor.examinar(tras(CPU, 1), 'hilo-0')?.relaciones).toEqual([]);
    expect(motor.examinar(tras(RTX), 'hilo-0')?.relaciones).toEqual([]);
    expect(motor.examinar(tras(RTX), 'hilo-0')?.valor).toBe('lleva 32 números');
    expect(motor.examinar(tras(RTX, 0), 'hilo-0')?.valor).toBe('lleva 1 número');
    expect(motor.examinar(tras(RTX), 'hilo-64')).toBeNull();
  });

  it('del bucle, por dónde va y dónde empieza', () => {
    expect(motor.examinar(tras(RTX, 0), 'bucle')?.valor).toBe('sin empezar');
    expect(motor.examinar(tras(RTX, 2), 'bucle')?.valor).toBe('distancia 8');
    expect(explicar(tras(RTX), 'bucle')).toContain('Empieza en 16');
    expect(explicar(tras({ ancho: 64, pregunta: true }), 'bucle')).toContain('aquí es 32');
  });

  it('de cada paso, con quién ha hablado cada uno', () => {
    const narrar = (configuracion: Configuracion, pasos: number): string => {
      const estado = tras(configuracion, pasos);
      const accion = motor.siguiente(estado) ?? { tipo: 'sumar' };
      return motor
        .reducir(estado, accion)
        .sucesos.map((suceso) => motor.narrar(suceso).texto)
        .join(' ');
    };
    expect(narrar(RTX, 0)).toBe('Cada hilo suma lo que lleva el que está a distancia 16.');
    expect(narrar(CPU, 0)).toBe(
      'Cada hilo pide lo que lleva el que está a distancia 16, y en su subgrupo no hay nadie tan lejos.',
    );
    expect(narrar(RTX, 5)).toBe(
      'Los primeros de los 2 subgrupos añaden lo suyo al total, que queda en 64 de 64.',
    );
    expect(narrar(RADEON, 5)).toBe('El primero del subgrupo añade lo suyo al total, que queda en 32 de 64.');
    expect(narrar(RADEON, 6)).toBe('El kernel ha terminado.');
  });

  it('antes de cada paso, lo que va a pasar', () => {
    const antes = (pasos: number): string => {
      const estado = tras(RTX, pasos);
      const accion = motor.siguiente(estado);
      return accion === null ? '' : motor.describir(accion, estado);
    };
    expect(antes(1)).toBe('Cada hilo suma lo que lleva el que está a distancia 8');
    expect(antes(5)).toBe('El primero de cada subgrupo añade lo suyo al total');
    expect(antes(6)).toBe('');
  });
});

describe('las preguntas', () => {
  it.each([
    ['dos-gpu', 'En ninguna, y la diferencia sale al sumar el total', 'el total se queda en 32'],
    ['en-la-cpu', 'Dos', 'Las 2 últimas'],
    ['preguntando', '6', 'Da 6, una más'],
  ])('%s: %s', (id, esperada, dice) => {
    const escena = mesaDeLosSubgrupos.escenarios.find((escenario) => escenario.id === id);
    const respuesta = escena === undefined ? null : responderEscena(motor, escena);
    if (respuesta?.clase !== 'respondida') throw new Error(`«${id}» no tiene respuesta`);
    expect(escena?.prediccion?.opciones[respuesta.opcion]).toBe(esperada);
    expect(respuesta.explicacion).toContain(dice);
  });
});
