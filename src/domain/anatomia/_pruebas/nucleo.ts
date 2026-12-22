/** Una anatomía pequeña con tres niveles, para las pruebas que solo necesitan una. */
import type { IdLamina } from '../../compartido/identificadores.ts';
import type { Anatomia, Pieza } from '../anatomia.ts';
import type { Relacion, TipoDeRelacion } from '../relacion.ts';

export const pieza = (id: string, padre: string | null = null, extra: Partial<Pieza> = {}): Pieza => ({
  id,
  padre,
  nombre: id,
  categoria: 'ilustracion',
  queEs: 'q',
  porQue: 'p',
  sinElla: 's',
  ...extra,
});

export const vinculo = (
  tipo: TipoDeRelacion,
  desde: string,
  hacia: string,
  enLamina?: IdLamina,
): Relacion => ({
  tipo,
  desde,
  hacia,
  explicacion: `${desde} y ${hacia}.`,
  ...(enLamina === undefined ? {} : { enLamina }),
});

export const NUCLEO: Anatomia = {
  piezas: [
    pieza('nucleo'),
    pieza('frontal', 'nucleo'),
    pieza('prediccion', 'frontal'),
    pieza('cache-ops', 'frontal'),
    pieza('ejecucion', 'nucleo'),
    pieza('memoria', 'nucleo'),
    pieza('l1d', 'memoria'),
    pieza('tlb', 'memoria'),
    pieza('l2'),
  ],
  relaciones: [
    vinculo('controla', 'prediccion', 'cache-ops'),
    vinculo('alimenta', 'cache-ops', 'ejecucion'),
    vinculo('necesita', 'l1d', 'tlb'),
    vinculo('alimenta', 'l2', 'l1d'),
    vinculo('necesita', 'ejecucion', 'l1d'),
    vinculo('posee', 'memoria', 'l1d'),
    vinculo('copia', 'l1d', 'linea', 'lam-linea-de-cache'),
  ],
  recorridos: [
    {
      id: 'carga',
      titulo: 'Una carga',
      pasos: [
        { pieza: 'ejecucion', texto: 'pide' },
        { pieza: 'l1d', texto: 'busca' },
        { pieza: 'tlb', texto: 'traduce' },
        { pieza: 'l2', texto: 'entrega' },
      ],
    },
  ],
};
