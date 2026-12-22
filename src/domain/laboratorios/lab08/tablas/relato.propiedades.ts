/**
 * Lo que la narración da por cierto lo es en la tabla de ese momento, también en las que pierden claves
 * porque borran vaciando la casilla sin más.
 */
import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import type { Hecho } from './hechos.ts';
import {
  CONTROL_LAPIDA,
  LAPIDA,
  VACIA,
  clavesDe,
  direccionDeCasilla,
  claveEn,
  iniciarTabla,
  maximoDe,
  mirar,
  normalizar,
  sitioDe,
} from './modelo.ts';
import type { EstadoDeTabla, Operacion } from './modelo.ts';
import { aplicarPaso, motivoParaNoHacer, planear } from './planes.ts';
import { grupoDe, relato } from './relato.ts';

const dentro = (estado: EstadoDeTabla, clave: number): boolean =>
  clavesDe(estado, estado.cabecera.tabla).includes(clave);

/** Las afirmaciones que se pueden comprobar, con el estado de antes del paso. */
function revisar(antes: EstadoDeTabla, hecho: Hecho, texto: string): void {
  if (/no está\b|no puede estar más allá/u.test(texto) && 'clave' in hecho)
    expect(dentro(antes, hecho.clave), texto).toBe(false);
  if (texto.includes('ninguna búsqueda pasa de él') && hecho.tipo === 'borra') {
    const { tabla } = antes.cabecera;
    const grupo = grupoDe(hecho.casilla);
    const fuera = Array.from({ length: tabla.capacidad }, (_, casilla) => casilla).filter((casilla) => {
      const clave = claveEn(antes.memoria, tabla, casilla);
      return clave !== null && sitioDe(antes.forma, tabla, clave) === grupo && grupoDe(casilla) !== grupo;
    });
    expect(fuera, texto).toEqual([]);
  }
  if (hecho.tipo === 'pide-tabla') {
    const { tabla } = antes.cabecera;
    const lapidas = Array.from({ length: tabla.capacidad }, (_, casilla) =>
      tabla.control === null
        ? mirar(antes.memoria, direccionDeCasilla(tabla, casilla)) === LAPIDA
        : mirar(antes.memoria, tabla.control + casilla) === CONTROL_LAPIDA,
    ).filter(Boolean).length;
    expect([hecho.n, hecho.lapidas], texto).toEqual([clavesDe(antes, tabla).length, lapidas]);
    // Llena de verdad: entre claves y lápidas no cabe ni una más.
    expect(hecho.n + hecho.lapidas, texto).toBe(maximoDe(antes.forma, tabla.capacidad));
  }
  if (texto.includes('primera casilla libre') && hecho.tipo === 'busca-hueco') {
    const { tabla } = antes.cabecera;
    if (tabla.control === null)
      expect(mirar(antes.memoria, direccionDeCasilla(tabla, hecho.casilla)), texto).toBe(VACIA);
  }
}

const CLAVES = 44;
const operacion = fc.record({
  tipo: fc.constantFrom('poner' as const, 'poner' as const, 'buscar' as const, 'quitar' as const),
  clave: fc.nat(CLAVES),
}) satisfies fc.Arbitrary<Operacion>;

test.prop(
  [
    fc.constantFrom(
      ['lineal', 'a-lo-bruto'] as const,
      ['control', 'a-lo-bruto'] as const,
      ['control', 'lapidas'] as const,
      ['lineal', 'lapidas'] as const,
      ['robin-hood', 'desplazar'] as const,
      ['listas', 'desplazar'] as const,
    ),
    fc.record({
      capacidad: fc.constantFrom(8, 16, 32),
      semilla: fc.nat(20),
      bitsDeEtiqueta: fc.constantFrom(1, 7),
    }),
    // Muchas de entrada: los fallos raros piden que se llene un grupo entero y alguna clave se vaya a otro.
    fc.uniqueArray(fc.nat(CLAVES), { minLength: 20, maxLength: 28 }),
    fc.array(operacion, { maxLength: 40, size: 'max' }),
  ],
  { numRuns: 150 },
)('ninguna frase dice algo que la tabla desmienta', ([estrategia, borrado], resto, primeras, lista) => {
  let estado = iniciarTabla(
    normalizar({
      estrategia,
      borrado,
      ...resto,
      carga: 95,
      deUnVistazo: true,
      montonUsado: false,
      principio: 16,
    }),
  );
  const entran = primeras.map((clave) => ({ tipo: 'poner', clave }) as const);
  for (const una of [...entran, ...lista]) {
    if (motivoParaNoHacer(estado, una) !== null) continue;
    const { pasos, resultado } = planear(estado, una);
    const alEmpezar = estado;
    for (const paso of pasos) {
      revisar(estado, paso.hecho, relato.contar(paso).texto);
      estado = aplicarPaso(estado, paso);
    }
    const fin = relato.resolver(una, resultado);
    if (/ no está\b|no estaba/u.test(fin.replace('ya no está', '')))
      expect(dentro(alEmpezar, una.clave), fin).toBe(false);
    if (fin.includes('ya no está')) expect(dentro(estado, una.clave), fin).toBe(false);
    if (fin.includes('estaba repetida')) expect(dentro(estado, una.clave), fin).toBe(true);
  }
});
