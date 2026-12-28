import { fc, test as conPropiedades } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { escenariosDeOrden } from '#dominio/laboratorios/lab02/orden/escenarios.ts';
import { defectosDe, motorDeOrden } from '#dominio/laboratorios/lab02/orden/motor.ts';
import type { Configuracion, Instruccion } from '#dominio/laboratorios/lab02/orden/tipos.ts';
import { escribirProgramas, leerProgramas } from './programas-escritos.ts';

const libre = escenariosDeOrden.find(({ id }) => id === 'libre')?.configuracion;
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
  it('se leen las cuatro instrucciones, con o sin espacios', () => {
    const { variables, programas, alFinal } = leidos('y=1; mfence ;r1 = x\nr2 = xchg( x , 3 );xchg(y,2)');
    expect(variables).toEqual(['x', 'y']);
    expect(programas).toEqual([
      [
        { tipo: 'escribir', variable: 1, valor: 1 },
        { tipo: 'barrera' },
        { tipo: 'leer', variable: 0, registro: 'r1' },
      ],
      [
        { tipo: 'intercambiar', variable: 0, valor: 3, registro: 'r2' },
        { tipo: 'intercambiar', variable: 1, valor: 2, registro: null },
      ],
    ]);
    // Al final solo se miran las que escriben dos núcleos: de las demás ya se sabe cómo acaban.
    expect(alFinal).toEqual([1]);
  });

  it('todas las escenas se escriben y se vuelven a leer igual', () => {
    for (const { configuracion } of escenariosDeOrden) {
      const escrito = escribirProgramas(configuracion);
      const leida = leidos(escrito);
      expect(leida.programas).toEqual(configuracion.programas);
      expect(leida.variables).toEqual(configuracion.variables);
      expect(leida.alFinal).toEqual(configuracion.alFinal);
      expect(escribirProgramas(leida)).toBe(escrito);
    }
  });

  it('los búferes se vacían al final, y así se ve lo que esperan', () => {
    const { guion } = leidos('x = 1; r1 = y\ny = 1; r2 = x');
    expect(guion.map(({ tipo, nucleo }) => `${tipo} ${nucleo}`)).toEqual([
      'ejecutar 0',
      'ejecutar 1',
      'ejecutar 0',
      'ejecutar 1',
      'vaciar 0',
      'vaciar 1',
    ]);
  });

  it('dicen qué hay que corregir', () => {
    expect(error('')).toContain('Hace falta alguna lectura');
    expect(error('mfence')).toContain('Hace falta alguna lectura');
    expect(error('r1=x\nr2=x\nr3=x\nr4=x\nr5=x')).toBe('Caben 4 núcleos, y hay 5 renglones.');
    expect(error('x = 1')).toContain('Falta algo que mirar al final');
    expect(error('x = 12')).toContain('No se entiende «x = 12»');
    expect(error('r = 1')).toContain('No se entiende');
    expect(error('ax = 1')).toContain('No se entiende');
    expect(error('mfences')).toContain('No se entiende');
    expect(error('xchg(x, 1')).toContain('No se entiende');
    expect(error('r1 = x\nr1 = y')).toContain('su propio nombre');
    expect(error('r1=v;r2=w;r3=x;r4=y;r5=z')).toContain('entre 1 y 4 variables');
  });

  const instruccion = fc.oneof(
    fc.record({
      tipo: fc.constant('escribir' as const),
      variable: fc.nat(1),
      valor: fc.integer({ min: 1, max: 2 }),
    }),
    fc.record({ tipo: fc.constant('barrera' as const) }),
    fc.record({ tipo: fc.constant('leer' as const), variable: fc.nat(1) }),
  );
  const programas = fc
    .array(fc.array(instruccion, { minLength: 1, maxLength: 3 }), { minLength: 1, maxLength: 3 })
    .map((unos) =>
      unos.map((uno, nucleo) =>
        uno.map((paso, sitio): Instruccion =>
          paso.tipo === 'leer' ? { ...paso, registro: `r${3 * nucleo + sitio}` } : paso,
        ),
      ),
    );

  conPropiedades.prop([programas])(
    'lo que se acepta lo acepta también la mesa, y la historia acaba',
    (unos) => {
      const leida = leerProgramas(libre, escribirProgramas({ ...libre, programas: unos }));
      if ('error' in leida) {
        expect(leida.error).toMatch(/Hace falta|Falta algo|El tablero/u);
        return;
      }
      expect(defectosDe(leida)).toEqual([]);
      expect(escribirProgramas(leida)).toBe(escribirProgramas({ ...libre, programas: unos }));
      let estado = motorDeOrden.iniciar(leida);
      for (let paso = 0; paso < 40; paso += 1) {
        const accion = motorDeOrden.siguiente(estado);
        if (accion === null) break;
        estado = motorDeOrden.reducir(estado, accion).estado;
      }
      expect(estado.conseguidos).toHaveLength(1);
    },
  );
});
