import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { camposDeBits } from '#dominio/instrumentos/ins-campos-de-bits/instrumento.ts';
import { bytesDe, colocar, repartir } from '#dominio/instrumentos/ins-campos-de-bits/palabra.ts';
import type { CampoPuesto } from '#dominio/instrumentos/ins-campos-de-bits/palabra.ts';
import { bitsDeLaTira, comoQuedaEnLaMemoria, comoVaEnElRegistro } from './tira.ts';
import type { BitDeLaTira } from './tira.ts';

const DATO = repartir([
  { nombre: 'x', ancho: 3 },
  { nombre: 'y', ancho: 5 },
  { nombre: 'z', ancho: 1 },
]);
const con = (campos: readonly CampoPuesto[], valores: readonly number[]): number =>
  campos.reduce((palabra, campo, cual) => colocar(palabra, campo, valores[cual] ?? 0), 0);

const letras = (tira: readonly (readonly BitDeLaTira[])[]): readonly string[] =>
  tira.map((byte) => byte.map(({ campo }) => campo?.nombre.charAt(0) ?? '.').join(''));
const cifras = (tira: readonly (readonly BitDeLaTira[])[]): readonly string[] =>
  tira.map((byte) => byte.map(({ valor }) => valor).join(''));

describe('los 32 bits de una palabra, como están en la memoria', () => {
  it('son los del programa del capítulo', () => {
    const tira = bitsDeLaTira(con(DATO, [5, 17, 1]), DATO);
    expect(cifras(tira)).toEqual(['10001101', '00000001', '00000000', '00000000']);
    expect(letras(tira)).toEqual(['yyyyyxxx', '.......z', '........', '........']);
  });

  it('un campo que pasa de un byte a otro sigue en el de al lado', () => {
    const pareja = repartir([
      { nombre: 'par', ancho: 1 },
      { nombre: 'vueltas', ancho: 31 },
    ]);
    const tira = bitsDeLaTira(con(pareja, [0, 41]), pareja);
    expect(cifras(tira)).toEqual(['01010010', '00000000', '00000000', '00000000']);
    expect(letras(tira)).toEqual(['vvvvvvvp', 'vvvvvvvv', 'vvvvvvvv', 'vvvvvvvv']);
  });

  it('dice dónde empieza y dónde acaba cada campo dentro de su byte', () => {
    const [primero = [], segundo = []] = bitsDeLaTira(0, DATO);
    const lindes = (byte: readonly BitDeLaTira[]): string =>
      byte.map(({ empieza, acaba }) => (empieza ? (acaba ? 'o' : '[') : acaba ? ']' : '-')).join('');
    expect(lindes(primero)).toBe('[---][-]');
    expect(lindes(segundo)).toBe('-------o');
  });

  it('señala los bits que han cambiado, y si no había nada antes, ninguno', () => {
    const [antes, ahora] = [con(DATO, [5, 17, 1]), con(DATO, [5, 9, 1])];
    const cambian = (previa: number | null): readonly string[] =>
      bitsDeLaTira(ahora, DATO, previa).map((byte) =>
        byte.map(({ cambia }) => (cambia ? '^' : '.')).join(''),
      );
    expect(cambian(antes)).toEqual(['^^......', '........', '........', '........']);
    expect(cambian(ahora).join('')).not.toContain('^');
    expect(cambian(null).join('')).not.toContain('^');
  });

  it('los bytes salen en el orden de la memoria, con el bit de más peso delante', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 0xffff_ffff }),
        fc.array(fc.integer({ min: 1, max: 32 }), { minLength: 1, maxLength: 6 }),
        (palabra, anchos) => {
          const campos = repartir(anchos.map((ancho, cual) => ({ nombre: `c${cual}`, ancho }))).filter(
            (campo) => campo.palabra === 0,
          );
          const tira = bitsDeLaTira(palabra, campos);
          expect(cifras(tira).map((byte) => Number.parseInt(byte, 2))).toEqual(bytesDe([palabra]));
          for (const { nombre, ancho } of campos) {
            const suyos = tira.flat().filter(({ campo }) => campo?.nombre === nombre);
            expect(suyos).toHaveLength(ancho);
          }
        },
      ),
    );
  });
});

/** Una escena después de que avancen, por orden, los hilos que se digan. */
function tras(escena: string, ...hilos: readonly number[]) {
  const configuracion = camposDeBits.escenarios.find(({ id }) => id === escena)?.configuracion;
  if (configuracion === undefined) throw new Error(`No hay ninguna escena «${escena}»`);
  const { motor } = camposDeBits;
  const inicio = {
    estado: motor.iniciar(configuracion),
    sucesos: motor.reducir(motor.iniciar(configuracion), { tipo: 'avanzar', hilo: 9 }).sucesos,
  };
  return hilos.reduce((anterior, hilo) => motor.reducir(anterior.estado, { tipo: 'avanzar', hilo }), inicio);
}
const enElRegistro = ({ estado }: ReturnType<typeof tras>, cual: number): readonly (string | null)[] => {
  const hilo = estado.hilos[cual];
  if (hilo === undefined) throw new Error('No hay tantos hilos');
  return estado.campos.map((campo) => comoVaEnElRegistro(estado, hilo, campo));
};

describe('qué le pasa a cada campo', () => {
  it('en el registro, el suyo se trae, se vacía y se llena, y los demás solo van con él', () => {
    expect(enElRegistro(tras('cambiar-un-campo'), 0)).toEqual([null, null, null]);
    expect(enElRegistro(tras('cambiar-un-campo', 0), 0)).toEqual([null, 'traido', null]);
    expect(enElRegistro(tras('cambiar-un-campo', 0, 0), 0)).toEqual([null, 'vacio', null]);
    expect(enElRegistro(tras('cambiar-un-campo', 0, 0, 0), 0)).toEqual([null, 'puesto', null]);
    expect(enElRegistro(tras('cambiar-un-campo', 0, 0, 0, 0), 0)).toEqual([null, 'puesto', null]);
  });

  it('lo ajeno se queda viejo si la memoria cambia antes de guardar', () => {
    expect(enElRegistro(tras('dos-hilos', 0, 1, 0, 0), 1)).toEqual([null, 'traido']);
    expect(enElRegistro(tras('dos-hilos', 0, 1, 0, 0, 0), 1)).toEqual(['viejo', 'traido']);
    // El que ya ha guardado no vuelve a escribir nada, y lo que tenga da igual.
    expect(enElRegistro(tras('dos-hilos', 0, 1, 0, 0, 0, 1, 1, 1), 0)).toEqual(['puesto', null]);
  });

  it('en la memoria se ve lo que se acaba de guardar y lo que se ha pisado, con lo que valía', () => {
    const despues = tras('dos-hilos', 0, 1, 0, 0, 0, 1, 1, 1);
    const [par, vueltas] = despues.estado.campos.map((campo) => comoQuedaEnLaMemoria(despues.sucesos, campo));
    expect(par).toEqual({ como: 'pisado', valia: 1 });
    expect(vueltas).toEqual({ como: 'nuevo', valia: null });
    const antes = tras('dos-hilos', 0, 1, 0);
    expect(antes.estado.campos.map((campo) => comoQuedaEnLaMemoria(antes.sucesos, campo))).toEqual([
      null,
      null,
    ]);
  });

  it('lo que pone el lector a mano también es nuevo', () => {
    const { motor } = camposDeBits;
    const { estado } = tras('libre');
    const { sucesos } = motor.reducir(estado, { tipo: 'poner', campo: 'x', valor: 9 });
    expect(estado.campos.map((campo) => comoQuedaEnLaMemoria(sucesos, campo)?.como ?? null)).toEqual([
      'nuevo',
      null,
      null,
    ]);
  });
});
