import { fc, test as propiedad } from '@fast-check/vitest';
import { describe, expect, test } from 'vitest';
import { METODOS } from '#dominio/instrumentos/ins-corte-de-luz-en-el-diario/disco.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-corte-de-luz-en-el-diario/disco.ts';
import { iniciar, reducir } from '#dominio/instrumentos/ins-corte-de-luz-en-el-diario/historia.ts';
import type { Accion, Estado } from '#dominio/instrumentos/ins-corte-de-luz-en-el-diario/historia.ts';
import { instrumento } from '#dominio/instrumentos/ins-corte-de-luz-en-el-diario/instrumento.ts';
import {
  apuntesDe,
  barreraAntesDe,
  colaDe,
  cortarTras,
  corteMasCercano,
  siSeCortaTras,
} from './geometria.ts';

const { motor } = instrumento;
const COMPLETO: Configuracion = {
  metodo: 'diario-completo',
  esperaAntesDeConfirmar: true,
  esperaAntesDeSuSitio: true,
  conSuma: false,
};

const haciendo = (configuracion: Configuracion, acciones: readonly Accion[]): Estado =>
  acciones.reduce((estado, accion) => reducir(estado, accion).estado, iniciar(configuracion));

const configuraciones: fc.Arbitrary<Configuracion> = fc.record({
  metodo: fc.constantFrom(...METODOS),
  esperaAntesDeConfirmar: fc.boolean(),
  esperaAntesDeSuSitio: fc.boolean(),
  conSuma: fc.boolean(),
});

/** Un estado al que se llega eligiendo cada vez una de las cosas que pueden ocurrir. */
const estados: fc.Arbitrary<Estado> = fc
  .tuple(configuraciones, fc.array(fc.nat(), { maxLength: 14 }))
  .map(([configuracion, elecciones]) => {
    let estado = iniciar(configuracion);
    for (const eleccion of elecciones) {
      const posibles = motor.alternativas(estado);
      const elegida = posibles[eleccion % Math.max(1, posibles.length)];
      if (elegida !== undefined) ({ estado } = reducir(estado, elegida));
    }
    return estado;
  });

propiedad.prop([estados, fc.nat()])(
  'cortar entre dos papeletas deja en el disco las de arriba, y solo esas',
  (estado, eleccion) => {
    const cola = colaDe(estado);
    const lugar = eleccion % (cola.length + 1);
    const cortado = haciendo(estado.configuracion, cortarTras(cola, lugar));
    expect(cortado.fase.tipo).toBe('a-oscuras');
    expect(new Set(cortado.llegadas)).toEqual(new Set(cola.slice(0, lugar)));
    // Lo que se imprime en papel junto a ese corte es lo que sale al encender.
    let final = cortado;
    for (let accion = motor.siguiente(final); accion !== null; accion = motor.siguiente(final)) {
      final = reducir(final, accion).estado;
    }
    expect(final.fase).toMatchObject({ dictamen: siSeCortaTras(estado.configuracion, cola, lugar) });
  },
);

propiedad.prop([estados])('después de cortar, la cola sigue partida por el mismo sitio', (estado) => {
  const cola = colaDe(estado);
  const { length: escritas } = estado.llegadas;
  expect(colaDe(haciendo(estado.configuracion, cortarTras(cola, escritas)))).toEqual(cola);
});

propiedad.prop([estados])('cada barrera de la configuración sale una vez en la cola', (estado) => {
  const cola = colaDe(estado);
  const dibujadas = cola.flatMap((_, lugar) => barreraAntesDe(estado.configuracion, cola, lugar) ?? []);
  const hay = (motor.examinar(estado, 'memoria')?.partes ?? []).filter((id) => id.startsWith('barrera'));
  expect(dibujadas).toEqual(hay);
});

describe('la cola', () => {
  test('lo que se adelanta pasa delante de lo que falta', () => {
    const suelto = { ...COMPLETO, esperaAntesDeConfirmar: false };
    const estado = haciendo(suelto, [
      { tipo: 'llega', escritura: 'lista' },
      { tipo: 'llega', escritura: 'confirmacion' },
    ]);
    expect(colaDe(estado).slice(0, 4)).toEqual(['lista', 'confirmacion', 'copia-mapa', 'copia-inodo']);
  });

  test('las dos barreras, delante de la confirmación y detrás', () => {
    const cola = colaDe(iniciar(COMPLETO));
    expect(cola.map((_, lugar) => barreraAntesDe(COMPLETO, cola, lugar))).toEqual([
      null,
      null,
      null,
      null,
      'barrera-antes',
      'barrera-despues',
      null,
      null,
    ]);
    expect(barreraAntesDe(COMPLETO, cola, cola.length)).toBeNull();
  });
});

describe('el diario', () => {
  const renglones = (metodo: Configuracion['metodo']) =>
    apuntesDe({ ...COMPLETO, metodo }).map(({ id }) => id);

  test('la confirmación va la última, detrás de las copias', () => {
    expect(renglones('diario-completo')).toEqual([
      'lista',
      'copia-mapa',
      'copia-inodo',
      'copia-datos',
      'confirmacion',
    ]);
  });

  test('si los datos no se apuntan, no deja un hueco', () => {
    for (const metodo of ['metadatos-ordenado', 'metadatos-sin-orden'] as const)
      expect(renglones(metodo)).toEqual(['lista', 'copia-mapa', 'copia-inodo', 'confirmacion']);
  });

  test('sin diario no hay ninguno', () => {
    expect(renglones('sin-diario')).toEqual([]);
  });
});

propiedad.prop([configuraciones])('cada copia dice a qué bloque va, y nada más lo dice', (configuracion) => {
  for (const { id, copiaDe } of apuntesDe(configuracion))
    expect(copiaDe === null ? !id.startsWith('copia-') : id === `copia-${copiaDe}`).toBe(true);
});

test('las tijeras van al corte que queda más cerca del dedo', () => {
  const alturas = [10, 40, 70, 124];
  expect([-50, 10, 24, 26, 96, 98, 900].map((altura) => corteMasCercano(alturas, altura))).toEqual([
    0, 0, 0, 1, 2, 3, 3,
  ]);
  expect(corteMasCercano([], 10)).toBe(0);
});
