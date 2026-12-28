/**
 * Todas las mezclas posibles de envíos, llegadas y marcadores, contadas como en `mezclas.py`: tienen que salir las mismas, y con
 * los canales en orden no puede fallar ninguna.
 */
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import {
  bancoNuevo,
  dar,
  HAY,
  losQueCaben,
  total,
} from '#dominio/instrumentos/ins-marcadores-de-chandy-lamport/banco.ts';
import type { Banco } from '#dominio/instrumentos/ins-marcadores-de-chandy-lamport/banco.ts';

const RESULTADOS = readFileSync('ejemplos/relojes-logicos/instantanea/resultados.json', 'utf8').replaceAll(
  '\\n',
  '\n',
);

/** Lo que hay en un banco, sin el número de cada mensaje, que no cambia lo que puede pasar después. */
const claveDe = ({ sucursales, colas }: Banco): string =>
  [
    ...sucursales.map(({ dinero, planes, anotado, cerrados, enCamino }) =>
      [
        dinero,
        planes.length,
        anotado,
        [...cerrados].sort().join('+'),
        enCamino.map(({ de, cuanto }) => `${de}${cuanto}`).join('+'),
      ].join(),
    ),
    ...colas.map(({ mensajes }) => mensajes.map(({ cuanto }) => cuanto ?? 'm').join('+')),
  ].join('|');

function contar(enOrden: boolean): { readonly mezclas: number; readonly mal: number } {
  const vistos = new Map<string, { readonly mezclas: number; readonly mal: number }>();
  const desde = (banco: Banco): { readonly mezclas: number; readonly mal: number } => {
    const clave = claveDe(banco);
    const ya = vistos.get(clave);
    if (ya !== undefined) return ya;
    const pasos = losQueCaben(banco, enOrden, ['norte']);
    const suma =
      pasos.length === 0
        ? { mezclas: 1, mal: total(banco) === HAY ? 0 : 1 }
        : pasos
            .map((paso) => desde(dar(banco, paso)))
            .reduce((van, una) => ({ mezclas: van.mezclas + una.mezclas, mal: van.mal + una.mal }), {
              mezclas: 0,
              mal: 0,
            });
    vistos.set(clave, suma);
    return suma;
  };
  return desde(bancoNuevo);
}

it.each([
  ['con marcadores', true],
  ['marcadores, canales en desorden', false],
] as const)('%s: las mismas mezclas, y las mismas mal', (como, enOrden) => {
  const [, mal, mezclas] = new RegExp(`${como} +(\\d+) mal de (\\d+)`, 'u').exec(RESULTADOS) ?? [];
  expect(contar(enOrden)).toEqual({ mezclas: Number(mezclas), mal: Number(mal) });
});
