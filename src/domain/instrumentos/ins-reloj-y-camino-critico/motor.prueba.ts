import { describe, expect, it } from 'vitest';
import { responderEscena } from '#aplicacion/laboratorio/respuestas.ts';
import { mesaDelReloj } from './instrumento.ts';
import { motor, periodoMinimo } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';

function alFinal(configuracion: Configuracion): Estado {
  let estado = motor.iniciar(configuracion);
  for (let accion = motor.siguiente(estado); accion !== null; accion = motor.siguiente(estado)) {
    ({ estado } = motor.reducir(estado, accion));
  }
  return estado;
}

const guardados = (cifras: number, periodo: number, lista: readonly number[]): readonly (number | null)[] =>
  alFinal({ cifras, periodo, lista }).guardados;

describe('un acumulador hecho de NAND', () => {
  it('va guardando las sumas parciales si el reloj le deja tiempo', () => {
    expect(guardados(4, 16, [5, 3, 1, 4, 2])).toEqual([5, 8, 9, 13, 15]);
    expect(guardados(8, 24, [200, 55, 1])).toEqual([200, 255, 0]);
  });

  it('guarda una suma a medias si el reloj va demasiado rápido', () => {
    expect(guardados(4, 8, [5, 3, 1, 4, 2])).toEqual([5, 7, 14, 11, 13]);
    expect(guardados(8, 15, [255, 1])).toEqual([255, 224]);
  });

  it('con sumas sin acarreos aguanta un reloj que con acarreos falla', () => {
    expect(guardados(4, 8, [2, 4, 1, 8])).toEqual([2, 6, 7, 15]);
  });

  it('no da por guardado un registro que sigue oscilando cuando llega el flanco siguiente', () => {
    expect(guardados(4, 14, [7, 2, 7])).toEqual([7, 9, null]);
  });

  it('cuenta lo que hay que esperar: tres pasos del registro, los de la suma y dos de antelación', () => {
    expect(periodoMinimo(4)).toBe(15);
    expect(periodoMinimo(8)).toBe(23);
  });

  it('con el periodo mínimo acierta, y con dos pasos menos ya hay listas que fallan', () => {
    for (let caso = 0; caso < 4096; caso += 41) {
      const lista = [caso % 16, Math.floor(caso / 16) % 16, Math.floor(caso / 256)];
      const total = lista.reduce((suma, dato) => suma + dato, 0) % 16;
      expect(guardados(4, periodoMinimo(4), lista).at(-1)).toBe(total);
    }
    expect(guardados(4, periodoMinimo(4) - 2, [7, 2, 7]).at(-1)).toBe(8);
    expect(guardados(4, periodoMinimo(4) - 2, [7, 1, 7]).at(-1)).toBe(15);
  });
});

describe('lo que se ve por el camino', () => {
  it('el botón de ir al flanco da los pasos que falten y se para en él', () => {
    const inicial = motor.iniciar({ cifras: 4, periodo: 16, lista: [5, 3] });
    const { estado } = motor.reducir(inicial, { tipo: 'hasta-el-flanco' });
    expect(estado.paso).toBe(16);
    expect(estado.guardados).toEqual([]);
    expect(motor.reducir(estado, { tipo: 'hasta-el-flanco' }).estado.guardados).toEqual([5]);
  });

  it('dice cuántos pasos lleva quieta la suma cuando llega el flanco', () => {
    let estado = motor.iniciar({ cifras: 4, periodo: 16, lista: [5, 3] });
    ({ estado } = motor.reducir(estado, { tipo: 'hasta-el-flanco' }));
    const margen = motor
      .examinar(estado, 'sumador')
      ?.cifras?.find(({ nombre }) => nombre === 'pasos sin cambiar');
    expect(Number(margen?.valor)).toBeGreaterThan(2);
  });

  it('cuando acaba la lista no queda nada que hacer', () => {
    const fin = alFinal({ cifras: 4, periodo: 16, lista: [5, 3] });
    expect(motor.reducir(fin, { tipo: 'paso' })).toEqual({
      estado: fin,
      sucesos: [{ tipo: 'lista-acabada' }],
    });
  });
});

describe('las escenas contestan lo que cuenta el capítulo', () => {
  it.each([
    ['cinco-numeros', '13'],
    ['ocho-cifras', '224'],
    ['sin-acarreos', 'Bien'],
    ['casi-siempre', 'Solo la primera'],
  ])('%s: %s', (id, esperada) => {
    const escena = mesaDelReloj.escenarios.find((escenario) => escenario.id === id);
    const respuesta = escena === undefined ? null : responderEscena(motor, escena);
    expect(
      respuesta?.clase === 'respondida' ? escena?.prediccion?.opciones[respuesta.opcion] : respuesta,
    ).toBe(esperada);
  });
});
