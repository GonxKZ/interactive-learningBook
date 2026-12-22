import { describe, expect, it } from 'vitest';
import { aplicarGrabados, crearGrabadora, ensayar, escribirMemoria, leerMemoria } from './grabadora.ts';

interface Cabecera {
  readonly n: number;
  readonly raiz: number;
}

const partida = {
  memoria: escribirMemoria({ 100: 7, 108: 9, 116: 11 }),
  cabecera: { n: 3, raiz: 100 },
  otra: 'cosa',
};
const crear = () => crearGrabadora<string, Cabecera>(partida);

describe('la grabadora', () => {
  it('apunta cada lectura y cada escritura en el paso en el que ocurren', () => {
    const g = crear();
    expect(g.leer(100, 8)).toBe(7);
    expect(g.leer(108, 8, true)).toBe(9);
    g.comparar();
    g.comparar(3);
    g.paso('mirar');
    g.escribir(116, 4, 5);
    g.paso('cambiar');
    g.paso('nada');
    expect(g.pasos()).toEqual([
      {
        hecho: 'mirar',
        accesos: [
          { tipo: 'lectura', direccion: 100, bytes: 8, salto: false },
          { tipo: 'lectura', direccion: 108, bytes: 8, salto: true },
        ],
        escribe: {},
        comparaciones: 4,
        cabecera: null,
      },
      {
        hecho: 'cambiar',
        accesos: [{ tipo: 'escritura', direccion: 116, bytes: 4, salto: false }],
        escribe: { 116: 5 },
        comparaciones: 0,
        cabecera: null,
      },
      { hecho: 'nada', accesos: [], escribe: {}, comparaciones: 0, cabecera: null },
    ]);
  });

  it('una instrucción vectorial es un solo acceso, y deja o trae varios datos', () => {
    const g = crear();
    expect(g.leerJuntos(100, 8, 3)).toEqual([7, 9, 11]);
    g.escribirJuntos(100, 4, [1, 2]);
    g.paso('juntos');
    expect(g.pasos()[0]).toMatchObject({
      accesos: [
        { tipo: 'lectura', direccion: 100, bytes: 24, salto: false },
        { tipo: 'escritura', direccion: 100, bytes: 8, salto: false },
      ],
      escribe: { 100: 1, 104: 2 },
    });
  });

  it('lee lo que acaba de escribir, y la memoria de partida no cambia', () => {
    const g = crear();
    g.escribir(100, 8, 1);
    g.paso('uno');
    expect(g.leer(100, 8)).toBe(1);
    expect(g.leer(108, 8)).toBe(9);
    expect(partida.memoria).toBe('100:7 108:9 116:11');
  });

  it('no inventa lo que hay donde nadie ha escrito', () => {
    expect(() => crear().leer(255, 8)).toThrow('Nadie ha escrito en 0xff.');
  });

  it('la cabecera se guarda en el paso que la cambia', () => {
    const g = crear();
    g.ponerCabecera({ n: 4 });
    expect(g.cabecera()).toEqual({ n: 4, raiz: 100 });
    g.paso('sube');
    g.paso('sigue');
    expect(g.pasos().map(({ cabecera }) => cabecera)).toEqual([{ n: 4, raiz: 100 }, null]);
  });

  it('mirar para contarlo no es un acceso', () => {
    const g = crear();
    g.escribir(100, 8, 1);
    expect(g.mirar(100)).toBe(1);
    expect(g.mirar(108)).toBe(9);
    g.paso('uno');
    expect(g.pasos()[0]?.accesos).toHaveLength(1);
  });

  it.each([
    ['una lectura', (g: ReturnType<typeof crear>) => g.leer(100, 8)],
    ['una comparación', (g: ReturnType<typeof crear>) => g.comparar()],
    ['un cambio de cabecera', (g: ReturnType<typeof crear>) => g.ponerCabecera({ n: 4 })],
  ])('se queja si %s se queda fuera de los pasos', (_, hacer) => {
    const g = crear();
    g.paso('uno');
    hacer(g);
    expect(() => g.pasos()).toThrow('después de su último paso');
    g.paso('dos');
    expect(g.pasos()).toHaveLength(2);
  });
});

describe('ensayar', () => {
  it('deja lo mismo que grabar y repetir lo grabado', () => {
    const tarea = (g: ReturnType<typeof crear>): void => {
      const [primero = 0, segundo = 0] = g.leerJuntos(100, 8, 2);
      g.comparar();
      g.escribir(116, 8, primero + segundo + g.mirar(116));
      g.escribirJuntos(200, 4, [g.leer(116, 8), 5]);
      g.ponerCabecera({ n: g.cabecera().n + 1 });
      g.paso('todo');
    };
    const g = crear();
    tarea(g);
    const ensayado = ensayar(partida, tarea);
    expect(ensayado).toEqual(aplicarGrabados(partida, g.pasos()));
    expect(ensayado).toEqual({
      memoria: '100:7 108:9 116:27 200:27 204:5',
      cabecera: { n: 4, raiz: 100 },
      otra: 'cosa',
    });
    expect(leerMemoria(partida.memoria)[116]).toBe(11);
  });
});

describe('repetir lo grabado', () => {
  it('deja la memoria y la cabecera como las dejó el último paso, y no toca lo demás', () => {
    const g = crear();
    g.escribir(100, 8, 1);
    g.ponerCabecera({ n: 4 });
    g.paso('uno');
    g.escribir(100, 8, 2);
    g.escribir(200, 8, 3);
    g.paso('dos');
    expect(aplicarGrabados(partida, g.pasos())).toEqual({
      memoria: '100:2 108:9 116:11 200:3',
      cabecera: { n: 4, raiz: 100 },
      otra: 'cosa',
    });
    expect(aplicarGrabados(partida, g.pasos().slice(0, 1)).memoria).toBe('100:1 108:9 116:11');
    expect(leerMemoria(partida.memoria)[100]).toBe(7);
  });

  it('no copia nada si los pasos solo leen', () => {
    const g = crear();
    g.leer(100, 8);
    g.paso('lee');
    expect(aplicarGrabados(partida, g.pasos())).toBe(partida);
    g.ponerCabecera({ n: 4 });
    g.paso('cuenta');
    const despues = aplicarGrabados(partida, g.pasos());
    expect(despues).toEqual({ ...partida, cabecera: { n: 4, raiz: 100 } });
    expect(despues.memoria).toBe(partida.memoria);
  });
});

describe('la memoria escrita en un texto', () => {
  it('se lee lo que se escribió, también si ya no está a mano', () => {
    const muchas = Array.from({ length: 200 }, (_, orden) => ({ 16: orden, 24: orden + 0.5, 4096: -1 }));
    const escritas = muchas.map(escribirMemoria);
    expect(escritas.map(leerMemoria)).toEqual(muchas);
    expect(leerMemoria(escribirMemoria({}))).toEqual({});
  });

  it('da igual el orden en el que se escribió cada dato', () => {
    expect(escribirMemoria({ 300: 1, 20: 2 })).toBe(escribirMemoria({ 20: 2, 300: 1 }));
  });
});
