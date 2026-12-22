import { describe, expect, it } from 'vitest';
import { aplicarGrabados, crearGrabadora } from './grabadora.ts';

interface Cabecera {
  readonly n: number;
  readonly raiz: number;
}

const partida = { memoria: { 100: 7, 108: 9, 116: 11 }, cabecera: { n: 3, raiz: 100 }, otra: 'cosa' };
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
    expect(partida.memoria).toEqual({ 100: 7, 108: 9, 116: 11 });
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
      memoria: { 100: 2, 108: 9, 116: 11, 200: 3 },
      cabecera: { n: 4, raiz: 100 },
      otra: 'cosa',
    });
    expect(aplicarGrabados(partida, g.pasos().slice(0, 1)).memoria).toEqual({ 100: 1, 108: 9, 116: 11 });
    expect(aplicarGrabados(partida, [])).toEqual(partida);
    expect(partida.memoria[100]).toBe(7);
  });
});
