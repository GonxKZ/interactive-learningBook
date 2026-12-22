import { describe, expect, it } from 'vitest';
import {
  TAMANOS_DE_ACCESO,
  avisa,
  distanciaEntreBloques,
  valorDeSombra,
} from '#dominio/instrumentos/ins-calcular-la-sombra/sombra.ts';
import type { Montaje, Vida } from '#dominio/instrumentos/ins-calcular-la-sombra/sombra.ts';
import { accesos, sombras } from './observado.ts';

const PRIMERO = -16;
const con = (bytes: number, vida: Vida = 'vivo'): Montaje => ({ bytes, bloques: 2, vida });
const sombraDe = (montaje: Montaje, cuantos: number): readonly number[] =>
  Array.from({ length: cuantos }, (_, i) => valorDeSombra(montaje, PRIMERO + 8 * i));

describe('el modelo y AddressSanitizer de verdad', () => {
  it('ponen la misma sombra a los bloques de 1 a 200 bytes, vivos y liberados', () => {
    const vistas = sombras();
    expect(vistas).toHaveLength(200);
    for (const { bytes, distancia, vivo, liberado } of vistas) {
      expect(distanciaEntreBloques(bytes), `${String(bytes)} bytes`).toBe(distancia);
      expect(sombraDe(con(bytes), vivo.length), `${String(bytes)} bytes`).toEqual(vivo);
      expect(sombraDe(con(bytes, 'en-cuarentena'), liberado.length), `${String(bytes)} bytes`).toEqual(
        liberado,
      );
    }
  });

  it.each(accesos())('avisan de los mismos accesos de $tamano bytes en un bloque de $bytes', (visto) => {
    const tamano = TAMANOS_DE_ACCESO.find((posible) => posible === visto.tamano);
    if (tamano === undefined) throw new Error(`no hay accesos de ${String(visto.tamano)} bytes`);
    const montaje = con(visto.bytes);
    const avisos = Array.from({ length: visto.avisos.length }, (_, i) => {
      const desde = PRIMERO + i;
      return avisa(valorDeSombra(montaje, desde), { desde, tamano }) ? 'X' : '.';
    });
    expect(avisos.join('')).toBe(visto.avisos);
  });
});
