import { describe, expect, it } from 'vitest';
import { trozoDe } from '#dominio/lenguaje-l/posicion.ts';
import { empezar, reducir, type AccionDeTaller, type EstadoDeTaller } from './estado.ts';

const FUENTE = `regla cae(p: Particula, dt: Num) -> Particula {
    devuelve p con { vy: p.vy - 9.8 * dt };
}
`;
const elegidoEn = ({ programa, elegido }: EstadoDeTaller): string => {
  const lugar = programa.arbol.get(elegido);
  return lugar === undefined ? '' : trozoDe(programa.texto, lugar.nodo.tramo);
};
const tras = (estado: EstadoDeTaller, ...acciones: readonly AccionDeTaller[]): EstadoDeTaller =>
  acciones.reduce(reducir, estado);
const alEscribir = (texto: string): AccionDeTaller => ({ tipo: 'escribir', texto, cursor: 0 });

describe('el taller', () => {
  const inicial = empezar(FUENTE, 'p.vy - 9.8 * dt');

  it('empieza con el trozo que se le pide', () => {
    expect(elegidoEn(inicial)).toBe('p.vy - 9.8 * dt');
    expect(elegidoEn(empezar(FUENTE, 'no está'))).toBe(FUENTE);
    expect(() => empezar('regla', '')).toThrow('sin errores');
  });

  it('al tocar una letra elige el trozo más pequeño que hace algo', () => {
    const tocar = (donde: string): string =>
      elegidoEn(reducir(inicial, { tipo: 'elegir-letra', indice: FUENTE.indexOf(donde) }));
    expect(tocar('9.8')).toBe('9.8');
    expect(tocar('* dt')).toBe('9.8 * dt');
    // Un tipo no da nada por su cuenta, y el nombre de un campo es parte de la copia.
    expect(tocar('Num')).toBe(FUENTE.trimEnd());
    expect(tocar('vy:')).toBe('p con { vy: p.vy - 9.8 * dt }');
  });

  it('con un error sigue el último programa que estaba bien, y se puede arreglar', () => {
    const conError = tras(inicial, alEscribir(FUENTE.replace('};', '}')));
    expect(conError.programa).toBe(inicial.programa);
    const [error] = conError.analisis.errores;
    if (error === undefined) throw new Error('Tenía que haber un error');
    // Lo escrito ya no es lo que se mueve, así que sus letras no eligen nada.
    expect(reducir(conError, { tipo: 'elegir-letra', indice: 0 })).toBe(conError);
    const arreglado = reducir(conError, { tipo: 'arreglar', error });
    expect(arreglado.analisis.errores).toEqual([]);
    expect(arreglado.programa).not.toBe(inicial.programa);
  });

  it('cambiar el programa deja las partículas donde estaban, y poner otro las devuelve al principio', () => {
    const cambiado = tras(
      inicial,
      { tipo: 'marcha', enMarcha: true },
      alEscribir(FUENTE.replace('9.8', '1.6')),
    );
    expect(cambiado).toMatchObject({ partida: 0, enMarcha: true });
    const otro = reducir(cambiado, { tipo: 'poner-programa', fuente: FUENTE, elegido: '9.8' });
    expect(otro).toMatchObject({ partida: 1, enMarcha: true, cuantas: 2000 });
    expect(elegidoEn(otro)).toBe('9.8');
    expect(reducir(otro, { tipo: 'reiniciar' }).partida).toBe(2);
  });

  it('la partícula que se sigue está siempre entre las que hay', () => {
    const sigue = (cual: number): AccionDeTaller => ({ tipo: 'seguir', cual });
    expect(tras(inicial, sigue(5000)).siguiendo).toBe(1999);
    expect(tras(inicial, sigue(-3)).siguiendo).toBe(0);
    const una = tras(inicial, sigue(1500), { tipo: 'cuantas', cuantas: 1 });
    expect(una).toMatchObject({ siguiendo: 0, cuantas: 1, partida: 1 });
  });

  it('señalar una línea y abrir una hoja no cambian lo elegido', () => {
    const [renglon] = inicial.programa.hoja('pila')[0]?.renglones ?? [];
    if (renglon === undefined) throw new Error('Tenía que haber alguna línea');
    const senalado = reducir(inicial, { tipo: 'senalar', renglon });
    expect(senalado).toMatchObject({ senalado: renglon, elegido: inicial.elegido });
    expect(reducir(senalado, { tipo: 'abrir', hoja: 'pila' })).toMatchObject({
      abierta: 'pila',
      senalado: null,
    });
    expect(reducir(senalado, { tipo: 'elegir', nodo: 1 })).toMatchObject({ elegido: 1, senalado: null });
  });
});
