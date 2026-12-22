import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelAsignador } from './instrumento.ts';
import type { Estado, Politica } from './motor.ts';
import { motor, redondear } from './motor.ts';

const letra = fc.constantFrom(...Array.from('abcdefgh'));

probarAccionesDelLector(
  mesaDelAsignador,
  fc.oneof(
    { weight: 6, arbitrary: fc.constant({ tipo: 'paso' as const }) },
    {
      weight: 2,
      arbitrary: fc.record({ tipo: fc.constant('pedir' as const), bytes: fc.integer({ min: -2, max: 600 }) }),
    },
    { weight: 2, arbitrary: fc.record({ tipo: fc.constant('liberar' as const), nombre: letra }) },
  ),
);

const politica = fc.constantFrom<Politica>('primero', 'primero-por-direccion', 'siguiente', 'mejor', 'peor');

function terminar(estado: Estado): Estado {
  let actual = estado;
  for (let accion = motor.siguiente(actual); accion !== null; accion = motor.siguiente(actual)) {
    actual = motor.reducir(actual, accion).estado;
  }
  return actual;
}

/** Un asignador que solo sabe qué intervalos están ocupados. */
type Referencia = Map<string, { readonly en: number; readonly mide: number }>;

const cabe = (ocupados: Referencia, terreno: number, mide: number): boolean => {
  const enOrden = [...ocupados.values()].sort((una, otra) => una.en - otra.en);
  let hasta = 8;
  for (const { en, mide: suyo } of enOrden) {
    if (en - hasta >= mide) return true;
    hasta = en + suyo;
  }
  return terreno - 8 - hasta >= mide;
};

test.prop([politica, fc.array(fc.tuple(letra, fc.integer({ min: 0, max: 200 })), { maxLength: 40 })])(
  'dice que no cabe solo si no cabe en ningún sitio, nunca pisa un bloque vivo y al final vuelve todo a un hueco',
  (cual, cosas) => {
    const terreno = 1024;
    const vivos: Referencia = new Map();
    let estado = motor.iniciar({ politica: cual, funde: true, terreno, programa: [] });
    for (const [nombre, bytes] of cosas) {
      const vivo = vivos.has(nombre);
      const habiaSitio = cabe(vivos, terreno, redondear(bytes));
      estado = terminar({
        ...estado,
        programa: [vivo ? { tipo: 'liberar', nombre } : { tipo: 'pedir', nombre, bytes }],
      });
      if (vivo) {
        vivos.delete(nombre);
        continue;
      }
      const puesto = estado.bloques.find(({ de }) => de?.nombre === nombre);
      expect(puesto !== undefined).toBe(habiaSitio);
      if (puesto === undefined) continue;
      for (const { en, mide } of vivos.values()) {
        expect(puesto.en + puesto.mide <= en || en + mide <= puesto.en).toBe(true);
      }
      vivos.set(nombre, { en: puesto.en, mide: puesto.mide });
    }
    for (const nombre of vivos.keys()) {
      estado = terminar({ ...estado, programa: [{ tipo: 'liberar', nombre }] });
    }
    expect(estado.bloques).toEqual([{ en: 8, mide: terreno - 16, de: null, anteriorOcupado: true }]);
    expect(estado.lista).toEqual([8]);
  },
);
