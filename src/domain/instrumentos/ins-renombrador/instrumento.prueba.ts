import { describe, expect, test } from 'vitest';
import type { Final } from '#dominio/laboratorios/nucleo/motor.ts';
import { mesaDelRenombrador } from './instrumento.ts';
import { terminado } from './motor.ts';
import type { Configuracion, Estado } from './motor.ts';

const { escenarios, motor } = mesaDelRenombrador;

function escena(id: string) {
  const encontrada = escenarios.find((candidata) => candidata.id === id);
  if (encontrada === undefined) throw new Error(`No hay ninguna escena «${id}»`);
  return encontrada;
}

function finalDe(configuracion: Configuracion, horizonte: number): Final<Estado> {
  let estado = motor.iniciar(configuracion);
  for (let paso = 0; paso < horizonte; paso++) {
    const accion = motor.siguiente(estado);
    if (accion === null) break;
    estado = motor.reducir(estado, accion).estado;
  }
  return { estado, terminada: motor.siguiente(estado) === null };
}

/** Lo que contesta la escena y lo que explica, con los finales de verdad o con otros. */
function dosHistorias(id: string, cambiar: (finales: DosFinales) => DosFinales = (finales) => finales) {
  const { prediccion, comparar, configuracion, horizonte } = escena(id);
  if (prediccion?.segun !== 'las-dos-historias' || comparar === undefined)
    throw new Error(`«${id}» no compara dos historias`);
  const finales = cambiar([finalDe(configuracion, horizonte), finalDe(comparar.configuracion, horizonte)]);
  return {
    finales,
    opcion: prediccion.opciones[prediccion.correcta(finales)],
    explicacion: prediccion.explicacion(finales),
  };
}

type DosFinales = readonly [Final<Estado>, Final<Estado>];

const conEstado = (final: Final<Estado>, cambio: Partial<Estado>): Final<Estado> => ({
  ...final,
  estado: { ...final.estado, ...cambio },
});

/** Los mismos finales, pero la segunda historia tarda lo que la primera y unos ciclos más o menos. */
const aTantosCiclos =
  (diferencia: number) =>
  ([primera, segunda]: DosFinales): DosFinales => [
    primera,
    conEstado(segunda, { ciclo: primera.estado.ciclo + diferencia }),
  ];

describe('dos productos que comparten nombre', () => {
  test('renombrar ahorra siete ciclos, y la explicación dice los dos finales', () => {
    const { finales, opcion, explicacion } = dosHistorias('dos-productos');
    expect(finales.map(({ estado }) => estado.ciclo)).toEqual([11, 18]);
    expect(opcion).toBe('Más de tres');
    expect(explicacion).toContain('Con renombrado acaba en el ciclo 11, y sin él, en el 18.');
  });

  test.each([
    [0, 'Ninguno'],
    [1, 'Entre uno y tres'],
    [3, 'Entre uno y tres'],
    [4, 'Más de tres'],
  ])('con un ahorro de %i ciclos contesta «%s»', (ahorro, opcion) => {
    expect(dosHistorias('dos-productos', aTantosCiclos(ahorro)).opcion).toBe(opcion);
  });
});

test('si se apunta el destino antes de leer, el programa se queda a medias', () => {
  const { configuracion, comparar, horizonte } = escena('la-tabla-antes-de-leer');
  if (comparar === undefined) throw new Error('La escena no compara dos historias');
  expect(terminado(finalDe(configuracion, horizonte).estado)).toBe(false);
  expect(finalDe(comparar.configuracion, horizonte).estado.guardado).toEqual([10]);
});

describe('los dos bucles', () => {
  test('en la cadena solo hay una multiplicación en marcha, y en la otra, tres', () => {
    const { opcion, explicacion } = dosHistorias('dos-bucles');
    expect(opcion).toBe('Una');
    expect(explicacion).toContain('Llega a haber 1, y en el del `mov`, 3.');
  });

  test.each([
    [2, 'Dos'],
    [3, 'Tres'],
    [4, 'Más de tres'],
    [9, 'Más de tres'],
  ])('si en la cadena llegara a haber %i, contestaría «%s»', (maximo, opcion) => {
    const { opcion: dada } = dosHistorias('dos-bucles', ([suelto, cadena]) => [
      suelto,
      conEstado(cadena, { maximo }),
    ]);
    expect(dada).toBe(opcion);
  });
});

describe('cuando se vacía la lista de libres', () => {
  test('con ocho registros se tarda seis ciclos más que con dieciséis', () => {
    const { finales, opcion, explicacion } = dosHistorias('pocos-registros');
    expect(finales.map(({ estado }) => estado.ciclo)).toEqual([20, 14]);
    expect(opcion).toBe('Más de dos ciclos');
    expect(explicacion).toContain('Con ocho acaba en el ciclo 20, y con dieciséis, en el 14.');
  });

  test.each([
    [0, 'Nada, porque el programa solo usa cuatro nombres'],
    [-1, 'Uno o dos ciclos'],
    [-2, 'Uno o dos ciclos'],
    [-3, 'Más de dos ciclos'],
  ])('con una diferencia de %i ciclos contesta «%s»', (diferencia, opcion) => {
    expect(dosHistorias('pocos-registros', aTantosCiclos(diferencia)).opcion).toBe(opcion);
  });
});

test('con doce registros el bucle de ocho vueltas ya no acaba antes', () => {
  const { configuracion, horizonte } = escena('cuantos-bastan');
  const ciclos = (fisicos: number) => finalDe({ ...configuracion, fisicos }, horizonte).estado.ciclo;
  expect(ciclos(11)).toBeGreaterThan(ciclos(12));
  expect(ciclos(13)).toBe(ciclos(12));
  expect(ciclos(configuracion.fisicos)).toBeGreaterThan(ciclos(12));
});
