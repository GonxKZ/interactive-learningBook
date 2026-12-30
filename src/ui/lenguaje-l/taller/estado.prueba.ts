import { describe, expect, it } from 'vitest';
import { trozoDe } from '#dominio/lenguaje-l/posicion.ts';
import type { ProgramaDelTaller, Variacion } from '#dominio/lenguaje-l/taller/programas.ts';
import {
  empezar,
  reducir,
  trozoEn,
  variacionPuesta,
  type AccionDeTaller,
  type EstadoDeTaller,
} from './estado.ts';

const FUENTE = `regla cae(p: Particula, dt: Num) -> Particula {
    devuelve p con { vy: p.vy - 9.8 * dt };
}
`;
const LUNA: Variacion = {
  id: 'luna',
  rotulo: 'la gravedad de la Luna',
  cambia: [['9.8', '1.6']],
  elegido: '1.6 * dt',
  queHaPasado: 'Caen más despacio.',
  desdeElPrincipio: true,
};
const SUBE: Variacion = {
  id: 'sube',
  rotulo: 'una suma',
  cambia: [['vy - ', 'vy + ']],
  elegido: 'p.vy + 9.8 * dt',
  queHaPasado: 'Suben.',
};
const CAE: ProgramaDelTaller = {
  id: 'cae',
  titulo: 'Caen',
  fuente: FUENTE,
  elegido: 'p.vy - 9.8 * dt',
  variaciones: [LUNA, SUBE],
};

const elegidoEn = ({ programa, elegido }: EstadoDeTaller): string => {
  const lugar = programa.arbol.get(elegido);
  return lugar === undefined ? '' : trozoDe(programa.texto, lugar.nodo.tramo);
};
const tras = (estado: EstadoDeTaller, ...acciones: readonly AccionDeTaller[]): EstadoDeTaller =>
  acciones.reduce(reducir, estado);
const alEscribir = (texto: string): AccionDeTaller => ({ tipo: 'escribir', texto, cursor: 0 });
const probar = (variacion: Variacion, seMueve = true): AccionDeTaller => ({
  tipo: 'variar',
  variacion,
  seMueve,
});

describe('el taller', () => {
  const inicial = empezar(CAE, 'llvm');

  it('empieza con el trozo que se le pide y sin que nada se mueva', () => {
    expect(elegidoEn(inicial)).toBe('p.vy - 9.8 * dt');
    expect(inicial).toMatchObject({ abierta: 'llvm', enMarcha: false, empezada: false, siguiendo: 7 });
    expect(inicial.original).toBe(inicial.programa);
    expect(elegidoEn(empezar({ ...CAE, elegido: 'no está' }, 'pila'))).toBe(FUENTE);
    expect(() => empezar({ ...CAE, fuente: 'regla' }, 'pila')).toThrow('sin errores');
  });

  it('al tocar una letra elige el trozo más pequeño que hace algo', () => {
    const tocar = (donde: string): string =>
      elegidoEn(reducir(inicial, { tipo: 'elegir-letra', indice: FUENTE.indexOf(donde) }));
    expect(tocar('9.8')).toBe('9.8');
    expect(tocar('* dt')).toBe('9.8 * dt');
    // Un tipo no da nada por su cuenta, y el nombre de un campo es parte de la copia.
    expect(tocar('Num')).toBe(FUENTE.trimEnd());
    expect(tocar('vy:')).toBe('p con { vy: p.vy - 9.8 * dt }');
    // Lo que hay antes de la primera declaración no está dentro de ninguna: es el programa entero.
    const { programa } = empezar({ ...CAE, fuente: `# Caen.\n${FUENTE}` }, 'pila');
    expect(trozoEn(programa, 2)).toBe(programa.comprobado.programa.id);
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

  it('escribir deja las partículas donde estaban, y poner otro programa las devuelve al principio', () => {
    const cambiado = tras(
      inicial,
      { tipo: 'marcha', enMarcha: true },
      alEscribir(FUENTE.replace('9.8', '1.6')),
    );
    expect(cambiado).toMatchObject({ partida: 0, enMarcha: true, empezada: true });
    expect(cambiado.original).toBe(inicial.programa);
    const otro = reducir(cambiado, { tipo: 'poner-programa', programa: { ...CAE, elegido: '9.8' } });
    expect(otro).toMatchObject({
      partida: 1,
      enMarcha: true,
      empezada: true,
      abierta: 'llvm',
      cuantas: 2000,
    });
    expect(otro.analisis.texto).toBe(FUENTE);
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

  it('señalar una línea y abrir una etapa no cambian lo elegido', () => {
    const que = { nodo: 3, codigo: 'SUMA_N', glosa: 'Suma.' };
    const senalado = reducir(inicial, { tipo: 'senalar', que });
    expect(senalado).toMatchObject({ senalado: que, elegido: inicial.elegido });
    expect(reducir(senalado, { tipo: 'abrir', etapa: 'pila' })).toMatchObject({
      abierta: 'pila',
      senalado: null,
    });
    expect(reducir(senalado, { tipo: 'elegir', nodo: 1 })).toMatchObject({ elegido: 1, senalado: null });
  });
});

describe('los cambios que propone', () => {
  const inicial = empezar(CAE, 'llvm');

  it('se escriben solos, eligen su trozo y ponen en marcha las partículas', () => {
    const suben = reducir(inicial, probar(SUBE));
    expect(suben.analisis.texto).toBe(FUENTE.replace('vy - ', 'vy + '));
    expect(elegidoEn(suben)).toBe('p.vy + 9.8 * dt');
    expect(variacionPuesta(suben)).toBe(SUBE);
    expect(suben).toMatchObject({ enMarcha: true, empezada: true, partida: 0 });
  });

  it('no mueven nada si se ha pedido que nada se mueva', () => {
    expect(reducir(inicial, probar(SUBE, false))).toMatchObject({ enMarcha: false, empezada: false });
    // Pero si ya se movían, siguen.
    const yaSeMovian = tras(inicial, { tipo: 'marcha', enMarcha: true }, probar(SUBE, false));
    expect(yaSeMovian).toMatchObject({ enMarcha: true, empezada: true });
  });

  it('al tocar otra vez el mismo, el programa queda como estaba', () => {
    const deVuelta = tras(inicial, probar(SUBE), probar(SUBE));
    expect(deVuelta.analisis.texto).toBe(FUENTE);
    expect(elegidoEn(deVuelta)).toBe('p.vy - 9.8 * dt');
    expect(variacionPuesta(deVuelta)).toBeNull();
    expect(tras(inicial, probar(SUBE), { tipo: 'como-estaba' }).analisis.texto).toBe(FUENTE);
  });

  it('poner uno quita el otro', () => {
    const otra = tras(inicial, probar(SUBE), probar(LUNA));
    expect(variacionPuesta(otra)).toBe(LUNA);
    expect(otra.analisis.texto).toBe(FUENTE.replace('9.8', '1.6'));
  });

  it('el que solo se nota al salir devuelve las partículas a su sitio, también al quitarlo', () => {
    const puesta = reducir(inicial, probar(LUNA));
    expect(puesta.partida).toBe(1);
    expect(reducir(puesta, probar(LUNA)).partida).toBe(2);
    expect(reducir(puesta, probar(SUBE)).partida).toBe(1);
  });

  it('lo que ha escrito el lector se conserva, si se puede', () => {
    const conDoble = FUENTE.replace('* dt', '* 2.0 * dt');
    const encima = tras(inicial, alEscribir(conDoble), probar(LUNA));
    expect(encima.analisis.texto).toBe(conDoble.replace('9.8', '1.6'));
    // Ya no es la variación tal cual, así que lo que se cuenta de ella no valdría.
    expect(variacionPuesta(encima)).toBeNull();
    // Si el trozo que cambia ya no está, o si lo escrito tiene un error, se parte del programa de casa.
    for (const suyo of [FUENTE.replace('9.8', '3.7'), FUENTE.replace('};', '}')])
      expect(variacionPuesta(tras(inicial, alEscribir(suyo), probar(LUNA)))).toBe(LUNA);
  });
});
