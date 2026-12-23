/** Por qué cables pasa algo en un ciclo, según los mandos que estén puestos. */
import { celdaDe, ordenDe } from '#dominio/instrumentos/ins-cpu-minima/maquina.ts';
import type { Mandos, Maquina } from '#dominio/instrumentos/ins-cpu-minima/maquina.ts';
import type { HaPasado } from '#dominio/instrumentos/ins-cpu-minima/motor.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Viaje } from '../../laboratorio/vista.ts';
import type { Tramo } from './placa.ts';

export interface Uso {
  /** La celda que ve la memoria, si alguien le da una dirección. */
  readonly celda: number | null;
  readonly tramos: ReadonlySet<Tramo>;
}

export const SIN_USO: Uso = { celda: null, tramos: new Set() };

/** Lo que mueve cada operación de la ALU. Para dejar pasar el dato no hace falta el acumulador. */
const DE_LA_ALU: Readonly<Record<'suma' | 'y' | 'pasa', readonly Tramo[]>> = {
  suma: ['acumulador-alu', 'dato-alu', 'alu-acumulador'],
  y: ['acumulador-alu', 'dato-alu', 'alu-acumulador'],
  pasa: ['dato-alu', 'alu-acumulador'],
};

const DE_LA_DIRECCION = {
  contador: 'contador-memoria',
  instruccion: 'direccion-memoria',
  mano: 'mano-memoria',
} as const;

export function usoDe(maquina: Maquina, mandos: Mandos | null, aMano: boolean): Uso {
  if (mandos === null) return SIN_USO;
  const { direccion, memoria, instruccion, dato, alu, contador } = mandos;
  const { fase } = maquina;
  const miraElCodigo = !aMano && (fase === 'preparar' || fase === 'ejecutar');
  const tramos: readonly (Tramo | false)[] = [
    direccion !== null && DE_LA_DIRECCION[typeof direccion === 'number' ? 'mano' : direccion],
    memoria === 'lee' && instruccion && 'memoria-instruccion',
    memoria === 'lee' && dato && 'memoria-dato',
    memoria === 'escribe' && 'acumulador-memoria',
    contador === 'salta' && 'direccion-contador',
    miraElCodigo && 'codigo-control',
    miraElCodigo && fase === 'ejecutar' && ordenDe(maquina.instruccion) === 'JZ' && 'cero-control',
    ...(alu === null ? [] : DE_LA_ALU[alu]),
  ];
  return { celda: celdaDe(maquina, mandos), tramos: new Set(tramos.filter((tramo) => tramo !== false)) };
}

/** De qué pieza a qué pieza va cada cable. `null` si no une dos piezas: la dirección que se pone con el dedo. */
export const PIEZAS_DEL_TRAMO: Readonly<Record<Tramo, readonly [IdPieza, IdPieza] | null>> = {
  'contador-memoria': ['contador', 'memoria'],
  'direccion-memoria': ['instruccion/direccion', 'memoria'],
  'mano-memoria': null,
  'memoria-instruccion': ['memoria', 'instruccion'],
  'memoria-dato': ['memoria', 'dato'],
  'acumulador-memoria': ['acumulador', 'memoria'],
  'direccion-contador': ['instruccion/direccion', 'contador'],
  'acumulador-alu': ['acumulador', 'alu'],
  'dato-alu': ['dato', 'alu'],
  'alu-acumulador': ['alu', 'acumulador'],
  'acumulador-cero': ['acumulador', 'cero'],
  'cero-control': ['cero', 'control'],
  'codigo-control': ['instruccion/codigo', 'control'],
};

/** Primero llega la dirección, y entonces la memoria enseña lo que tiene. Lo mismo la ALU con sus dos números. */
const [PRIMERO, DESPUES] = [
  [0, 0.4],
  [0.45, 0.85],
] as const;

/** Lo que se mueve en un ciclo. Con varios seguidos, cada uno ocupa su parte del paso. */
export function viajesDe(
  { antes, despues, mandos, aMano }: HaPasado,
  [lugar, cuantos]: readonly [number, number],
): readonly Viaje[] {
  const { celda, tramos } = usoDe(antes, mandos, aMano);
  const viaje = (tramo: Tramo, que: number, cuando: readonly [number, number]): readonly Viaje[] => {
    const piezas = PIEZAS_DEL_TRAMO[tramo];
    if (piezas === null || !tramos.has(tramo)) return [];
    const [desde, hacia] = piezas;
    const [principio, final] = cuando;
    return [
      {
        desde,
        hacia,
        que: String(que),
        tramo: [(lugar + principio) / cuantos, (lugar + final) / cuantos],
      },
    ];
  };
  const leido = celda === null ? 0 : (antes.memoria[celda] ?? 0);
  return [
    ...viaje('contador-memoria', antes.contador, PRIMERO),
    ...viaje('direccion-memoria', celda ?? 0, PRIMERO),
    ...viaje('memoria-instruccion', leido, DESPUES),
    ...viaje('memoria-dato', leido, DESPUES),
    ...viaje('acumulador-memoria', antes.acumulador, DESPUES),
    ...viaje('direccion-contador', despues.contador, PRIMERO),
    ...viaje('acumulador-alu', antes.acumulador, PRIMERO),
    ...viaje('dato-alu', antes.dato, PRIMERO),
    ...viaje('alu-acumulador', despues.acumulador, DESPUES),
  ];
}
