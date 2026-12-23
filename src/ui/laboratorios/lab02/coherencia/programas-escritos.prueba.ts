import { fc, test as conPropiedades } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { escenariosDeCoherencia } from '#dominio/laboratorios/lab02/coherencia/escenarios.ts';
import { defectosDe } from '#dominio/laboratorios/lab02/coherencia/motor.ts';
import type { Configuracion, Operacion } from '#dominio/laboratorios/lab02/coherencia/tipos.ts';
import {
  COLOCACIONES,
  colocacionDe,
  colocar,
  escribirProgramas,
  leerProgramas,
  PASOS_COMO_MUCHO,
  porRondas,
  VALOR_COMO_MUCHO,
} from './programas-escritos.ts';

const libre = escenariosDeCoherencia.find(({ id }) => id === 'libre')?.configuracion;
if (libre === undefined) throw new Error('No está la escena libre.');

const leidos = (escrito: string): Configuracion => {
  const leida = leerProgramas(libre, escrito);
  if ('error' in leida) throw new Error(leida.error);
  return leida;
};
const error = (escrito: string): string => {
  const leida = leerProgramas(libre, escrito);
  return 'error' in leida ? leida.error : 'se ha leído bien';
};

describe('los programas escritos', () => {
  it('se leen los cuatro pasos que hay, con o sin espacios', () => {
    expect(leidos('a = 7; r=c ;b ++;echa  a').programas).toEqual([
      [
        { tipo: 'escribir', variable: 0, valor: 7 },
        { tipo: 'leer', variable: 2 },
        { tipo: 'sumar', variable: 1 },
        { tipo: 'echar', variable: 0 },
      ],
    ]);
  });

  it('un renglón vacío en medio es un núcleo que no hace nada', () => {
    const { programas, turnos } = leidos('a++\n\nb++');
    expect(programas.map(({ length }) => length)).toEqual([1, 0, 1]);
    expect(turnos).toEqual([0, 2]);
  });

  it('los turnos van por rondas', () => {
    expect(porRondas(leidos('a++; a++; a++\nb++\nr = c; r = c').programas)).toEqual([0, 1, 2, 0, 2, 0]);
    expect(porRondas([])).toEqual([]);
  });

  it('dicen qué hay que corregir', () => {
    expect(error('  \n ')).toContain('Hace falta algún núcleo');
    expect(error('\n;\na++\n').startsWith('se ha')).toBe(true);
    expect(error(';\n;')).toContain('Ningún núcleo hace nada');
    expect(error('a++\nb++\nc++\na++\nb++')).toBe('Caben 4 núcleos, y hay 5 renglones.');
    expect(error('a++;a++;a++;a++;a++;a++;a++')).toBe('El núcleo 0 tiene 7 pasos, y caben 6.');
    expect(error('a = 100')).toBe('El número mayor que cabe en el dibujo es 99.');
    expect(error('r = z')).toBe('No hay ninguna variable «z». Están a, b, c.');
    expect(error('z = 1')).toContain('«z»');
    expect(error('a--')).toContain('No se entiende «a--»');
    expect(error('xa++')).toContain('«xa»');
    expect(error('a = 7 8')).toContain('No se entiende');
  });

  const operacion: fc.Arbitrary<Operacion> = fc.oneof(
    fc.record({
      tipo: fc.constantFrom('leer' as const, 'sumar' as const, 'echar' as const),
      variable: fc.nat(2),
    }),
    fc.record({
      tipo: fc.constant('escribir' as const),
      variable: fc.nat(2),
      valor: fc.nat(VALOR_COMO_MUCHO),
    }),
  );
  const programas = fc
    .array(fc.array(operacion, { maxLength: PASOS_COMO_MUCHO }), { minLength: 1, maxLength: 4 })
    // El último renglón vacío no se distingue de que no haya más.
    .filter((unos) => (unos.at(-1)?.length ?? 0) > 0);

  conPropiedades.prop([programas])('se leen como se escribieron, y la mesa los acepta', (unos) => {
    const configuracion = { ...libre, programas: unos, turnos: porRondas(unos) };
    expect(leidos(escribirProgramas(configuracion))).toEqual(configuracion);
    expect(defectosDe(configuracion)).toEqual([]);
  });
});

describe('dónde caen las variables', () => {
  it.each(COLOCACIONES.map(({ id }) => id))('«%s» se pone y se reconoce', (id) => {
    const puesta = colocar(libre, id);
    expect(colocacionDe(puesta)).toBe(id);
    expect(defectosDe(puesta)).toEqual([]);
  });

  it.each(
    escenariosDeCoherencia.flatMap(({ id, configuracion }) =>
      COLOCACIONES.map((una) => [id, una.id, configuracion] as const),
    ),
  )('la escena «%s» admite «%s»', (_, cual, configuracion) => {
    expect(defectosDe(colocar(configuracion, cual))).toEqual([]);
  });

  it('la escena libre empieza con a y b juntas, y una que no existe no cambia nada', () => {
    expect(colocacionDe(libre)).toBe('dos-y-una');
    expect(colocar(libre, 'otra')).toBe(libre);
    expect(colocacionDe({ ...libre, variables: [{ nombre: 'a', byte: 8 }] })).toBe('');
  });
});
