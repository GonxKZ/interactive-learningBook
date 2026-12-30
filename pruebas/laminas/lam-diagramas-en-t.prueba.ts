/**
 * Que en la lámina de las T salga de cada compilación lo que tiene que salir. La regla es la de
 * `ejemplos/compiladores-que-se-compilan/tes`, y lo de comparar archivos se ha hecho con los compiladores de verdad de
 * `ejemplos/compiladores-que-se-compilan/arroba`.
 */
import { describe, expect, it, test } from 'vitest';
import { PASOS } from '../../contenido/laminas/lam-diagramas-en-t/casos.ts';
import type { Estado, Ficha, T } from '../../contenido/laminas/lam-diagramas-en-t/casos.ts';
import { RELATOS } from '../../contenido/laminas/lam-diagramas-en-t/relatos.ts';
import arroba from '../../ejemplos/compiladores-que-se-compilan/arroba/resultados.json' with { type: 'json' };
import tes from '../../ejemplos/compiladores-que-se-compilan/tes/resultados.json' with { type: 'json' };
import maquinas from '../../ejemplos/compiladores-que-se-compilan/tres-maquinas/resultados.json' with { type: 'json' };
import { mesaDelCompiladorQueAprende } from '#dominio/instrumentos/ins-compilador-que-aprende/instrumento.ts';
import { compilar, huella } from '#dominio/instrumentos/ins-compilador-que-aprende/motor.ts';

const loQueDijo = ({ pasos }: typeof arroba | typeof tes | typeof maquinas, cual: string): string => {
  const paso = pasos.find(({ id }) => id === cual);
  if (paso === undefined) throw new Error(`No se grabó el paso ${cual}`);
  return paso.salida;
};
const paso = (caso: string, numero: number): Estado => {
  const estado = PASOS[caso]?.[numero - 1];
  if (estado === undefined) throw new Error(`No hay paso ${String(numero)} en ${caso}`);
  return estado;
};
const ficha = ({ hay = [] }: Estado, cual: string): Ficha => {
  const una = hay.find(({ id }) => id === cual);
  if (una === undefined) throw new Error(`No está ${cual}`);
  return una;
};
/** Como lo escribe Python. */
const enPython = ({ de, a, en }: T): string => `T(de='${de}', a='${a}', en='${en}')`;

const compilaciones = Object.entries(PASOS).flatMap(([caso, estados]) =>
  estados.flatMap((estado, i) =>
    estado.compila === undefined
      ? []
      : [{ cual: `${caso} ${String(i + 1)}`, estado, con: estado.compila[0], sale: estado.compila[1] }],
  ),
);

describe('cada compilación', () => {
  test.each(compilaciones)('$cual da los brazos de la fuente y el pie que escribe quien compila', (una) => {
    const { con, sale, estado } = una;
    const fuente = ficha(estado, 'fuente');
    expect(con.de).toBe(fuente.en);
    expect(enPython(sale)).toBe(enPython({ ...fuente, en: con.a }));
    // La versión también es la de la fuente.
    expect(sale.version).toBe(fuente.version);
    // Un error o una trampa llega por la fuente o por el que compila.
    expect(sale.carga ?? false).toBe((fuente.carga ?? false) || (con.carga ?? false));
    // En la mudanza, además, el que compila corre en la máquina que dice el rótulo.
    if (estado.historia === 'mudanza') expect(estado.rotulo).toBe(`en la máquina ${con.en}`);
  });

  it('la mudanza acaba como la de `tes.py`', () => {
    const [cruzado, nuevo] = loQueDijo(tes, 'mudanza').trim().split('\n');
    expect(enPython(ficha(paso('mudarse', 3), 'cruzado'))).toBe(cruzado);
    expect(enPython(ficha(paso('mudarse', 5), 'nuevo'))).toBe(nuevo);
  });
});

describe('lo que no se puede y lo que sí', () => {
  const dice = (cual: string): string | undefined =>
    loQueDijo(tes, 'tropiezos')
      .split('\n')
      .find((linea) => linea.startsWith(cual))
      ?.slice(cual.length + 2);

  it('el cruzado no corre en B', () => {
    const { en } = ficha(paso('copiar-el-cruzado', 2), 'cruzado');
    expect(dice('copiar el cruzado a B')).toBe(`en B no se puede ejecutar algo escrito en ${en}`);
  });
  it('la fuente de BCPL no encaja en un compilador de C', () => {
    const estado = paso('con-un-compilador-de-c', 2);
    const [fuente, deC] = [ficha(estado, 'fuente'), ficha(estado, 'de-c')];
    expect(dice('con un compilador de C')).toBe(
      `no encajan, uno está en ${fuente.en} y el otro lee ${deC.de}`,
    );
  });
  it('un año después se compila en B, y el que escribe ARM solo cambia el pie', () => {
    const otro = paso('un-ano-despues', 3).compila?.[1];
    const leyenda = paso('cambia-el-pie', 3).leyenda;
    expect(dice('un año después, en B')).toBe(otro && enPython(otro));
    expect(dice('con uno que escribe ARM')).toBe(leyenda && enPython(leyenda));
  });
  it('los tres que existen existen', () => {
    expect(loQueDijo(maquinas, 'gcc')).toContain('x86_64-linux-gnu');
    expect(loQueDijo(maquinas, 'tres')).toContain('AArch64');
    expect(loQueDijo(arroba, 'traduce')).toContain('#include <stdio.h>');
  });
});

describe('las comparaciones, con los compiladores de arroba', () => {
  const nota = (caso: string, numero: number): string | undefined => paso(caso, numero).nota?.dice;

  it('en las tres etapas', () => {
    expect(loQueDijo(arroba, 'etapas')).toContain('uno y dos son distintos');
    expect(nota('la-primera-con-la-segunda', 2)).toBe('distintas');
    expect(loQueDijo(arroba, 'etapas')).toContain('dos y tres son iguales');
    expect(nota('tres-etapas', 5)).toBe('iguales');
    expect(loQueDijo(arroba, 'cada-vez-otra')).toContain('n2 y n3 son distintos');
    expect(nota('no-salen-iguales', 2)).toBe('distintas');
  });
  it('en los dos caminos', () => {
    const aparte = loQueDijo(arroba, 'aparte');
    expect(aparte).toContain('aparte y tres son distintos');
    expect(nota('demasiado-pronto', 2)).toBe('distintos');
    expect(aparte).toContain('comprobado y tres son iguales');
    expect(nota('dos-caminos', 5)).toBe('iguales');
    expect(aparte).toContain('comprobado y bisnieto son distintos');
    expect(nota('con-una-trampa', 3)).toBe('distintos');
    expect(loQueDijo(arroba, 'se-repite')).toContain('son iguales');
    expect(nota('consigo-mismo', 2)).toBe('iguales');
    expect(loQueDijo(arroba, 'a-la-vista')).toContain('comprobado2 y dudoso son iguales');
    expect(nota('escrita-en-la-fuente', 3)).toBe('iguales');
  });
  it('si lo compiló la versión de antes, se empieza por la fuente de esa', () => {
    const [primera, ...comparados] = loQueDijo(arroba, 'version-de-antes').trim().split('\n');
    // La segunda versión escribe algo que la primera no escribía.
    expect(primera).toBe('char version[] = "arroba 2";');
    expect(comparados).toEqual([
      'nuevo y el-mismo son distintos',
      'nuevo y por-fuera son iguales, byte a byte',
    ]);
    expect(nota('lo-hizo-el-de-antes', 2)).toBe('distintos');
    expect(nota('lo-hizo-el-de-antes', 4)).toBe('iguales');
  });
  it('si los dos llevan la misma trampa, coinciden', () => {
    const estante = mesaDelCompiladorQueAprende.escenarios.find(({ id }) => id === 'dos-caminos')
      ?.configuracion.estante;
    const [dudoso, otro] = ['dudoso', 'otro'].map((cual) => estante?.find(({ nombre }) => nombre === cual));
    if (dudoso === undefined || otro === undefined) throw new Error('Faltan los dos compiladores');
    const llega = (deConfianza: typeof otro): string =>
      huella(compilar('arroba', compilar('arroba', deConfianza, 'aparte'), 'comprobado'));
    expect(llega(otro)).not.toBe(huella(dudoso));
    expect(llega({ ...otro, recuerdos: true })).toBe(huella(dudoso));
    expect(nota('la-misma-trampa', 3)).toBe('iguales');
  });
});

describe('los números de los relatos', () => {
  const deLaPieza = (pieza: string): string =>
    (RELATOS[pieza]?.apartados ?? []).flatMap(({ parrafos }) => parrafos).join('\n');

  it('el 13 que pasa de uno a otro sin estar en la fuente', () => {
    const dijo = loQueDijo(arroba, 'mal-copiado');
    expect(dijo).toContain('printf("hola%c", 13);');
    expect(dijo).toContain('veces que sale 13 en arroba.arr: 0');
    expect(deLaPieza('pascal/a-mano').includes('escribe 13 en vez de 10')).toBe(true);
  });
  it('el 12 que no ve la comparación', () => {
    const dijo = loQueDijo(arroba, 'no-lo-usa');
    expect(dijo).toContain('v2 y v3 son iguales');
    expect(dijo).toContain('char salto = 12;');
    expect(deLaPieza('gcc/fuente').includes('que tendría que valer 11, y se escribe un 12')).toBe(true);
  });
});
