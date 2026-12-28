import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { FORMAS } from './estado.ts';
import type { Configuracion } from './estado.ts';
import { cuelga, momentosDe, vidaDelFaro } from './vidas.ts';

const grabado = z
  .object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) })
  .parse(JSON.parse(readFileSync('ejemplos/referencias/vidas-del-instrumento/resultados.json', 'utf8')));

/** Lo que escribiría el programa: cuándo nace y muere el faro, dónde acaba la línea y si al mirarlo está encendido. */
function segunLasReglas(configuracion: Configuracion): string {
  const momentos = momentosDe(configuracion);
  const { nace, muere } = vidaDelFaro(configuracion);
  const vueltas = configuracion.forma === 'bucle' ? 2 : 1;
  const escrito = momentos.flatMap((momento, i): readonly string[] => {
    const encendido = i > nace && i < muere;
    const antes = i === nace ? ['nace'] : [];
    const alMorir = i === muere ? ['muere'] : [];
    switch (momento) {
      case 'nacer':
      case 'ligar':
        return [...antes, ...alMorir];
      case 'acabar':
        // El bucle no tiene un punto y coma donde escribir nada.
        return [...alMorir, ...(configuracion.forma === 'bucle' ? [] : [';'])];
      case 'mirar':
        return Array.from({ length: vueltas }, () => (encendido ? 'encendido' : 'apagado'));
      case 'cerrar':
        return [...alMorir, '}'];
    }
  });
  return `${configuracion.forma}: ${escrito.join(' ')}`;
}

describe('cuánto dura el faro', () => {
  it.each(['gcc-cpp20', 'gcc-cpp23', 'clang-cpp20', 'clang-cpp23'])('es lo que duró con %s', (paso) => {
    const salida = grabado.pasos
      .find(({ id }) => id === paso)
      ?.salida.trimEnd()
      .split('\n');
    const edicion = paso.endsWith('cpp20') ? 'cpp20' : 'cpp23';
    expect(salida).toEqual(FORMAS.map((forma) => segunLasReglas({ forma, edicion })));
  });
});

describe('lo que cuelga', () => {
  it('es lo que se liga a través de algo que el compilador no ve', () => {
    const enCpp = (edicion: Configuracion['edicion']) => FORMAS.filter((forma) => cuelga({ forma, edicion }));
    expect(enCpp('cpp20')).toEqual(['funcion', 'parentesis', 'new', 'bucle']);
    expect(enCpp('cpp23')).toEqual(['funcion', 'parentesis', 'new']);
  });
});
