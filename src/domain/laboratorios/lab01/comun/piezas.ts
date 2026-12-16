/**
 * Detección exacta de las piezas que cambian entre dos estados de una mesa.
 *
 * El contrato del laboratorio pide que los sucesos de un paso citen las piezas que de verdad han
 * cambiado (según `haCambiado`) y no citen piezas intactas. Calcularlo aquí garantiza coherencia entre
 * la anatomía y las narraciones en las cuatro mesas del laboratorio 1.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado, type PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';

function recolectar<Estado>(
  estado: Estado,
  raices: (estado: Estado) => readonly IdPieza[],
  examinar: (estado: Estado, id: IdPieza) => PiezaViva | null,
): Map<IdPieza, PiezaViva> {
  const mapa = new Map<IdPieza, PiezaViva>();
  const cola: IdPieza[] = [...raices(estado)];
  for (const id of cola) {
    if (mapa.has(id)) continue;
    const pieza = examinar(estado, id);
    if (pieza === null) continue;
    mapa.set(id, pieza);
    for (const parte of pieza.partes) cola.push(parte);
  }
  return mapa;
}

export function piezasCambiadas<Estado>(
  antes: Estado,
  despues: Estado,
  raices: (estado: Estado) => readonly IdPieza[],
  examinar: (estado: Estado, id: IdPieza) => PiezaViva | null,
): readonly IdPieza[] {
  const mapaAntes = recolectar(antes, raices, examinar);
  const mapaDespues = recolectar(despues, raices, examinar);
  const cambiadas: IdPieza[] = [];
  for (const id of new Set<IdPieza>([...mapaAntes.keys(), ...mapaDespues.keys()])) {
    if (haCambiado(mapaAntes.get(id) ?? null, mapaDespues.get(id) ?? null)) cambiadas.push(id);
  }
  return cambiadas;
}
