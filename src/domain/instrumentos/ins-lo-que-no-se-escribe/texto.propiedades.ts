import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { textoDeTramo } from '#dominio/evidencia/trozo.ts';
import { PROGRAMAS } from './programas.ts';
import type { Callada, Programa } from './programas.ts';
import { versionExplicita } from './texto.ts';

/** Líneas de relleno sin cifras: las marcas que se buscan llevan una, así que no aparecen por casualidad. */
const relleno = fc.string({ unit: fc.constantFrom('a', 'b', ' ', '\n', '=', ';'), maxLength: 12 });
const huecos = fc.array(fc.record({ antes: relleno, por: relleno }), { minLength: 1, maxLength: 6 });

interface Hueco {
  readonly antes: string;
  readonly por: string;
}

const marcaDe = (indice: number): string => `<${String(indice)}>`;

/** Un programa con una marca en cada hueco, y una callada por marca, dadas en el orden que se diga. */
function programaCon(datos: readonly Hueco[], final: string, delReves: boolean): Programa {
  const calladas = datos.map(({ por }, indice): Callada => ({
    id: `callada-${String(indice)}`,
    nombre: '',
    operacion: 'sumar',
    queHace: '',
    seComprueba: '',
    escrita: [{ donde: { en: marcaDe(indice) }, por }],
  }));
  return {
    ...PROGRAMAS.c,
    texto: datos.map(({ antes }, indice) => antes + marcaDe(indice)).join('') + final,
    calladas: delReves ? calladas.toReversed() : calladas,
  };
}

describe('leyes de la versión que lo escribe todo', () => {
  test.prop([huecos, relleno, fc.boolean()])(
    'cambia cada marca por lo suyo y deja lo demás como estaba',
    (datos, final, delReves) => {
      const { texto } = versionExplicita(programaCon(datos, final, delReves));
      expect(texto).toBe(datos.map(({ antes, por }) => antes + por).join('') + final);
    },
  );

  test.prop([huecos, relleno, fc.boolean()])(
    'cada tramo señala lo que se ha escrito, en el orden del texto',
    (datos, final, delReves) => {
      const { texto, cambiados } = versionExplicita(programaCon(datos, final, delReves));
      expect(cambiados.map(({ callada, tramo }) => [callada, textoDeTramo(texto, tramo)])).toEqual(
        datos.map(({ por }, indice) => [`callada-${String(indice)}`, por]),
      );
    },
  );
});
