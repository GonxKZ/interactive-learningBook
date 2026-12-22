import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { arrancar, avanzar, terminada } from './maquina.ts';
import { PROGRAMA, conCambios } from './programa.ts';
import { leerPrograma } from './sintaxis.ts';

const ejemplo = new URL('../../../../ejemplos/leer-un-programa/particulas/', import.meta.url);
const resultados: unknown = JSON.parse(readFileSync(new URL('resultados.json', ejemplo), 'utf8'));

/** Lo que escribió el programa de verdad, compilado con GCC, en uno de los pasos del ejemplo. */
function salidaReal(paso: string): string {
  if (typeof resultados === 'object' && resultados !== null && 'pasos' in resultados) {
    const { pasos } = resultados;
    if (Array.isArray(pasos)) {
      const lista: readonly unknown[] = pasos;
      for (const uno of lista) {
        if (typeof uno !== 'object' || uno === null || !('id' in uno) || !('salida' in uno)) continue;
        if (uno.id === paso && typeof uno.salida === 'string')
          return uno.salida.replace('‹A›', '‹dirección›');
      }
    }
  }
  throw new Error(`no hay resultados del paso ${paso}`);
}

function correr(fuente: string): {
  readonly escrito: string;
  readonly codigo: number | null;
  readonly hechas: number;
} {
  const programa = leerPrograma(fuente);
  let maquina = arrancar(programa);
  while (!terminada(maquina)) maquina = avanzar(programa, maquina).maquina;
  return maquina;
}

describe('el programa de las partículas', () => {
  it('es el mismo archivo que se compila en el capítulo, letra por letra', () => {
    expect(PROGRAMA).toBe(readFileSync(new URL('particulas.c', ejemplo), 'utf8'));
  });

  it('ejecutado aquí escribe lo mismo que compilado con GCC', () => {
    const { escrito, codigo } = correr(PROGRAMA);
    expect(escrito).toBe(salidaReal('ejecutar'));
    expect(codigo).toBe(0);
  });

  it('buscando en la casilla 5 también escribe lo mismo que compilado', () => {
    expect(correr(conCambios({ donde: 5, preguntas: 'en-orden' })).escrito).toBe(salidaReal('donde-cinco'));
  });

  it('sin cambios es el programa tal cual', () => {
    expect(conCambios({ donde: 1, preguntas: 'en-orden' })).toBe(PROGRAMA);
  });

  it('con las preguntas al revés, y buscando donde no hay nadie, se para al leer fuera del array', () => {
    const fuente = conCambios({ donde: 5, preguntas: 'al-reves' });
    expect(fuente.split('\n')[81]).toBe('  while (caja[i].x != x && i < n) {');
    const programa = leerPrograma(fuente);
    let maquina = arrancar(programa);
    while (!terminada(maquina)) maquina = avanzar(programa, maquina).maquina;
    expect(maquina.problema).toEqual({ linea: 82, motivo: 'lee `caja[4].x`, que no existe' });
  });
});
