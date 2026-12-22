/**
 * Las tres estructuras contra un `Set`, con miles de secuencias de operaciones al azar, y sus
 * invariantes después de cada operación.
 */
import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { casos } from '#dominio/compartido/_pruebas/casos.ts';
import { rango } from '../comun/numeros.ts';
import { VACIA, casillaIdeal, elementos, esMiembro, iniciarConjunto, leer, normalizar } from './modelo.ts';
import type { Forma, EstadoDelConjunto, Estructura, Handle, Operacion } from './modelo.ts';
import { aplicarPlan, motivoParaNoHacer, planear } from './planes.ts';
import type { OperacionComun } from './planes.ts';

const UNIVERSO = 64;

const configuracion = (estructura: Estructura, sinLimpiar: boolean, semilla: number): Forma =>
  normalizar({
    estructura,
    universo: UNIVERSO,
    sinLimpiar,
    semilla,
    handles: false,
    generacion: 0,
    casillas: 16,
  });

const operacion: fc.Arbitrary<OperacionComun> = fc.oneof(
  { weight: 6, arbitrary: fc.record({ tipo: fc.constant('meter' as const), valor: fc.nat(UNIVERSO - 1) }) },
  { weight: 3, arbitrary: fc.record({ tipo: fc.constant('quitar' as const), valor: fc.nat(UNIVERSO - 1) }) },
  {
    weight: 3,
    arbitrary: fc.record({ tipo: fc.constant('contiene' as const), valor: fc.nat(UNIVERSO - 1) }),
  },
  { weight: 1, arbitrary: fc.record({ tipo: fc.constant('recorrer' as const) }) },
  { weight: 1, arbitrary: fc.record({ tipo: fc.constant('vaciar' as const) }) },
);

/** Cada elemento se encuentra desde su casilla ideal sin pasar por una vacía. */
function tablaBienFormada(estado: EstadoDelConjunto): boolean {
  const { casillas } = estado.configuracion;
  return Array.from({ length: casillas }, (_, casilla) => casilla).every((casilla) => {
    const valor = leer(estado, 'casillas', casilla);
    if (valor === VACIA) return true;
    for (let mirada = casillaIdeal(valor, casillas); mirada !== casilla; mirada = (mirada + 1) % casillas)
      if (leer(estado, 'casillas', mirada) === VACIA) return false;
    return true;
  });
}

const ordenados = (valores: Iterable<number>): readonly number[] =>
  [...valores].sort((una, otra) => una - otra);
const UNIVERSO_ENTERO = rango(0, UNIVERSO);

function invariantes(estado: EstadoDelConjunto, modelo: ReadonlySet<number>): void {
  const lista = elementos(estado);
  expect(ordenados(lista)).toEqual(ordenados(modelo));
  switch (estado.configuracion.estructura) {
    case 'disperso':
      expect(UNIVERSO_ENTERO.filter((valor) => esMiembro(estado, valor))).toEqual(ordenados(modelo));
      expect(estado.memoria.n).toBe(modelo.size);
      expect(lista.map((valor) => leer(estado, 'disperso', valor))).toEqual([...lista.keys()]);
      break;
    case 'hash':
      expect(estado.memoria.n).toBe(modelo.size);
      expect(tablaBienFormada(estado)).toBe(true);
      break;
    case 'bits':
      break;
  }
}

test.prop(
  [
    fc.constantFrom<Estructura>('disperso', 'bits', 'hash'),
    fc.boolean(),
    fc.nat(),
    fc.array(operacion, { maxLength: 60, size: 'max' }),
  ],
  { numRuns: casos(600) },
)(
  'cada estructura contesta lo mismo que un Set y conserva sus invariantes',
  (estructura, sinLimpiar, semilla, lista) => {
    let estado = iniciarConjunto(configuracion(estructura, sinLimpiar, semilla));
    const modelo = new Set<number>();
    const capacidad = estado.configuracion.casillas - 1;
    for (const una of lista) {
      expect(motivoParaNoHacer(estado, una)).toBeNull();
      const plan = planear(estado, una);
      expect(plan.pasos.length).toBeGreaterThan(0);
      switch (una.tipo) {
        case 'meter': {
          const llena = estructura === 'hash' && modelo.size >= capacidad;
          const esperado = modelo.has(una.valor) ? 'ya-estaba' : llena ? 'llena' : 'metido';
          expect(plan.resultado).toEqual({ tipo: esperado });
          if (!llena) modelo.add(una.valor);
          break;
        }
        case 'quitar':
          expect(plan.resultado).toEqual({ tipo: modelo.has(una.valor) ? 'quitado' : 'no-estaba' });
          modelo.delete(una.valor);
          break;
        case 'contiene':
          expect(plan.resultado).toEqual({ tipo: modelo.has(una.valor) ? 'esta' : 'no-esta' });
          break;
        case 'recorrer':
          expect(plan.resultado.tipo).toBe('recorrido');
          if (plan.resultado.tipo === 'recorrido') expect(new Set(plan.resultado.elementos)).toEqual(modelo);
          break;
        case 'vaciar':
          expect(plan.resultado).toEqual({ tipo: 'vaciado' });
          modelo.clear();
          break;
      }
      estado = aplicarPlan(estado, plan);
      invariantes(estado, modelo);
    }
  },
);

test.prop([fc.uniqueArray(fc.nat(UNIVERSO - 1), { maxLength: 40, size: 'max' })], { numRuns: casos(500) })(
  'quitar los pares hace lo mismo que el bucle escrito sobre una lista cualquiera',
  (valores) => {
    const lleno = valores
      .map((valor): Operacion => ({ tipo: 'meter', valor }))
      .reduce(
        (estado, una) => aplicarPlan(estado, planear(estado, una)),
        iniciarConjunto(configuracion('disperso', false, 0)),
      );
    const esperada = [...valores];
    for (let indice = 0; indice < esperada.length; indice += 1) {
      if ((esperada[indice] ?? 1) % 2 !== 0) continue;
      const ultimo = esperada.pop();
      if (indice < esperada.length && ultimo !== undefined) esperada[indice] = ultimo;
    }
    const adelante = planear(lleno, { tipo: 'quitar-pares', sentido: 'adelante' });
    expect(elementos(aplicarPlan(lleno, adelante))).toEqual(esperada);
    expect(adelante.resultado).toMatchObject({ escapados: esperada.filter((valor) => valor % 2 === 0) });

    const atras = planear(lleno, { tipo: 'quitar-pares', sentido: 'atras' });
    const quedan = aplicarPlan(lleno, atras);
    const impares = valores.filter((valor) => valor % 2 !== 0);
    expect(new Set(elementos(quedan))).toEqual(new Set(impares));
    expect(atras.resultado).toMatchObject({ escapados: [] });
    invariantes(quedan, new Set(impares));
  },
);

test.prop(
  [
    fc.integer({ min: 0, max: 8 }),
    fc.array(fc.tuple(fc.nat(2), fc.nat(15), fc.nat()), { maxLength: 100, size: 'max' }),
  ],
  {
    numRuns: casos(1000),
  },
)(
  'un handle vale si su ranura está viva y, con bits de generación, si su generación es la de la ranura',
  (bits, lista) => {
    let estado = iniciarConjunto(
      normalizar({ ...configuracion('disperso', false, 0), universo: 16, handles: true, generacion: bits }),
    );
    const generaciones = new Map<number, number>();
    const vivos = new Set<number>();
    const emitidos: Handle[] = [];
    for (const [eleccion, ranura, cual] of lista) {
      const elegido = emitidos[cual % Math.max(1, emitidos.length)];
      const una: Operacion | null =
        eleccion === 0
          ? vivos.has(ranura)
            ? null
            : { tipo: 'crear', ranura }
          : elegido === undefined
            ? null
            : { tipo: eleccion === 1 ? 'usar' : 'destruir', handle: elegido };
      if (una === null) continue;
      expect(motivoParaNoHacer(estado, una)).toBeNull();
      const plan = planear(estado, una);
      const actual = (slot: number) => (bits > 0 ? (generaciones.get(slot) ?? 0) : 0);
      if (una.tipo === 'crear') {
        const handle = { ranura, generacion: actual(ranura) };
        expect(plan.resultado).toEqual({ tipo: 'creado', handle });
        emitidos.push(handle);
        vivos.add(ranura);
      } else {
        const { ranura: suya, generacion } = una.handle;
        const vale = vivos.has(suya) && generacion === actual(suya);
        // Si la generación da la vuelta, un handle viejo vuelve a coincidir, y el modelo también lo dice.
        const esperado = una.tipo === 'usar' ? (vale ? 'vale' : 'no-vale') : vale ? 'destruido' : 'no-vale';
        expect(plan.resultado.tipo).toBe(esperado);
        if (esperado === 'destruido') {
          vivos.delete(suya);
          generaciones.set(suya, (actual(suya) + 1) % 2 ** bits);
        }
      }
      estado = aplicarPlan(estado, plan);
      expect(new Set(elementos(estado))).toEqual(vivos);
    }
  },
);
