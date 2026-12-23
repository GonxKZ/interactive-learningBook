/** Lo que tiene que cumplirse en cualquier deducción que salga bien, sin preguntar a ningún compilador. */
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { COMUN, escribirCaso, escribirCasoRaro } from '../../../../../pruebas/lab05/deduccion/generador.ts';
import { valoresDe } from './deduccion.ts';
import type { Deduccion, Pareja } from './deduccion.ts';
import { rellenar } from './huecos.ts';
import type { Valores } from './huecos.ts';
import { estudiarLinea } from './linea.ts';
import type { CapaPuesta } from './superponer.ts';
import { Taller } from './taller.ts';
import { escribirTipo } from './tipos.ts';

const DE_SIEMPRE = COMUN.split('\n').filter((linea) => !linea.startsWith('#'));

const casoDe = (semilla: number) => (semilla % 3 === 0 ? escribirCasoRaro(semilla) : escribirCaso(semilla));

const seDeduce = ({ encaje, dentro }: CapaPuesta): boolean =>
  encaje !== 'sin-deducir' && dentro.every(seDeduce);
const posicionDe = ({ respuestas, dentro }: CapaPuesta): number | null =>
  respuestas[0]?.posicion ?? dentro.map(posicionDe).find((una) => una !== null) ?? null;

/** De un paquete, a cada pareja le toca su elemento. */
function losDe(suya: Deduccion, { puesta }: Pareja): Valores {
  const posicion = puesta === null ? null : posicionDe(puesta);
  return new Map(
    [...valoresDe(suya)].map(([nombre, valor]) => [
      nombre,
      valor.clase === 'lista' && posicion !== null ? (valor.valores[posicion] ?? valor) : valor,
    ]),
  );
}

/** Sin lo que se puede añadir o quitar al pasar el argumento: `const`, `volatile` y `noexcept`. */
const enEsqueleto = (texto: string): string => texto.replaceAll(/\b(?:const|volatile|noexcept)\b| /gu, '');

describe('en cualquier línea', () => {
  test.prop([fc.nat(1_000_000)], { examples: [[158_409]] })(
    'con los huecos llenos, el patrón tapa el tipo entero',
    (semilla) => {
      const { cabecera, linea } = casoDe(semilla);
      const antes = [...DE_SIEMPRE, ...cabecera].join('\n');
      const estudiada = estudiarLinea(antes, linea);
      if (estudiada.clase !== 'deduccion') return;
      const taller = new Taller(antes);
      for (const suya of estudiada.candidatas) {
        if (suya.fallo !== null) continue;
        const biblioteca = {
          leerArgumento: taller.leerCon(suya.molde.huecos),
          resolver: taller.resolver,
        };
        for (const pareja of suya.parejas) {
          if (pareja.puesta === null || !seDeduce(pareja.puesta)) continue;
          const relleno = rellenar(pareja.moldeListo, losDe(suya, pareja), biblioteca);
          const queda = relleno.ok ? escribirTipo(relleno.tipo) : relleno.prohibicion.mensaje;
          expect(enEsqueleto(queda)).toBe(enEsqueleto(escribirTipo(pareja.tipoListo)));
        }
      }
    },
  );

  test.prop([fc.nat(1_000_000)], { examples: [[679_797]] })(
    'escribir a mano lo que se deduce da la misma función',
    (semilla) => {
      const { cabecera, linea, que } = casoDe(semilla);
      const antes = [...DE_SIEMPRE, ...cabecera].join('\n');
      const estudiada = estudiarLinea(antes, linea);
      if (que !== 'llamada' || estudiada.clase !== 'deduccion' || estudiada.candidatas.length > 1) return;
      const [suya] = estudiada.candidatas;
      const nombre = /^f\d+/u.exec(linea)?.[0];
      if (suya?.fallo !== null || nombre === undefined) return;
      const valores = [...valoresDe(suya).values()];
      if (valores.length === 0 || valores.some(({ clase }) => clase === 'lista')) return;
      const escritos = valores.map((valor) =>
        valor.clase === 'tipo'
          ? escribirTipo(valor.tipo)
          : valor.clase === 'numero'
            ? String(valor.numero)
            : '',
      );
      // Si ya hay algo escrito, va dentro de lo que se escribe ahora: `f<char>(x)` pasa a `f<char, int>(x)`.
      const conTodo = estudiarLinea(antes, linea.replace(/^[^(]+/u, `${nombre}<${escritos.join(', ')}>`));
      const otra = conTodo.clase === 'deduccion' ? conTodo.candidatas[0] : undefined;
      expect(otra?.fallo ?? null).toBeNull();
      expect(otra?.tipo).toEqual(suya.tipo);
      expect(otra?.rellenos.every(({ origen }) => origen === 'escrito')).toBe(true);
    },
  );
});
