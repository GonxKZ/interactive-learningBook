/** Las disecciones desmontan trozos de los programas que se han ejecutado, y no versiones parecidas. */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import clase from '#contenido/disecciones/dis-clase-en-cpp.ts';
import firma from '#contenido/disecciones/dis-firma-en-rust.ts';
import principal from '#contenido/disecciones/dis-main-de-java.ts';
import sustitucion from '#contenido/disecciones/dis-sustitucion-en-bash.ts';
import { defectosDeAnatomia } from '#dominio/anatomia/defectos.ts';
import type { Tramo } from '#dominio/evidencia/evidencia.ts';

const CASOS = [
  [clase, 'nace-y-muere/nace.cpp'],
  [principal, 'particula/Principal.java'],
  [firma, 'buscar/buscar.rs'],
  [sustitucion, 'particula/particula.sh'],
] as const;

const desde = ({ linea, columna }: Tramo): number => linea * 1000 + columna;
const hasta = ({ lineaFinal, columnaFinal }: Tramo): number => lineaFinal * 1000 + columnaFinal;

describe.each(CASOS.map(([diseccion, archivo]) => ({ diseccion, archivo, id: diseccion.id })))(
  '$id',
  ({ diseccion, archivo }) => {
    it('su texto está tal cual en el programa', () => {
      const programa = readFileSync(`ejemplos/leer-otros-lenguajes/${archivo}`, 'utf8');
      const sinSangria = (texto: string): string => texto.replaceAll(/^ +/gmu, '');
      expect(sinSangria(programa)).toContain(sinSangria(diseccion.texto));
    });

    it('explica cada pieza y la une a otras', () => {
      expect(defectosDeAnatomia(diseccion)).toEqual([]);
    });

    it('cada pieza ocupa un tramo, dentro del de la que la contiene', () => {
      expect(Object.keys(diseccion.tramos).sort()).toEqual(diseccion.piezas.map(({ id }) => id).sort());
      for (const { id, padre } of diseccion.piezas) {
        if (padre === null) continue;
        const fuera = (diseccion.tramos[id] ?? []).filter(
          (tramo) =>
            !(diseccion.tramos[padre] ?? []).some(
              (suyo) => desde(suyo) <= desde(tramo) && hasta(tramo) <= hasta(suyo),
            ),
        );
        expect(fuera, id).toEqual([]);
      }
    });
  },
);
