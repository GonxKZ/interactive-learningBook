/** Lo que se puede señalar: la memoria con sus bloques, la sombra que la describe y la cuenta que las une. */
import type { PiezaViva, RelacionViva } from '../../laboratorios/nucleo/motor.ts';
import {
  DESPLAZAMIENTO,
  GRANO,
  LIBERADO,
  bloqueDe,
  direccionDe,
  direccionDeSombra,
  distanciaEntreBloques,
  esUnError,
  esNegativo,
  valorDeSombra,
  zonaDelante,
} from './sombra.ts';
import type { Acceso, Montaje } from './sombra.ts';

/** Lo que ya se ha calculado. Cada paso rellena un dato. */
export interface Calculado {
  readonly sombra: number | null;
  readonly valor: number | null;
  readonly avisa: boolean | null;
  readonly contrastado: boolean;
}

export const hexadecimal = (numero: number): string => `\`0x${numero.toString(16)}\``;
export const enByte = (valor: number): string => `\`${valor.toString(16).padStart(2, '0')}\``;
const cuantos = (numero: number): string => (numero === 1 ? '1 byte' : `${String(numero)} bytes`);

const NOMBRES = 'abcdefgh';
export const nombreDeBloque = (bloque: number): string => NOMBRES[bloque] ?? String(bloque + 1);

/** Los granos que se enseñan, de la zona roja del primer bloque a la que sigue al último. */
export function granosDe({ bytes, bloques }: Montaje): readonly number[] {
  const desde = -zonaDelante(bytes) / GRANO;
  const hasta = (bloques * distanciaEntreBloques(bytes)) / GRANO;
  return Array.from({ length: hasta - desde }, (_, i) => desde + i);
}

/** Granos seguidos que son del mismo bloque o de la misma zona roja. */
export interface Tramo {
  readonly id: string;
  readonly bloque: number | null;
  readonly granos: readonly number[];
}

export function tramosDe(montaje: Montaje): readonly Tramo[] {
  const tramos: Tramo[] = [];
  let zonas = 0;
  for (const grano of granosDe(montaje)) {
    const bloque = bloqueDe(montaje, grano * GRANO);
    const ultimo = tramos.at(-1);
    if (ultimo?.bloque === bloque) {
      tramos[tramos.length - 1] = { ...ultimo, granos: [...ultimo.granos, grano] };
      continue;
    }
    const id = bloque === null ? `zona-roja-${String(++zonas)}` : `bloque-${nombreDeBloque(bloque)}`;
    tramos.push({ id, bloque, granos: [grano] });
  }
  return tramos;
}

const orden = (montaje: Montaje, grano: number): number => grano + zonaDelante(montaje.bytes) / GRANO;
export const idDeGrano = (montaje: Montaje, grano: number): string =>
  `grano-${String(orden(montaje, grano))}`;
export const idDeSombra = (montaje: Montaje, grano: number): string =>
  `sombra/${String(orden(montaje, grano))}`;

export function decirValor(valor: number): string {
  if (valor === 0) return 'Se pueden tocar los ocho bytes de su grupo.';
  if (valor === LIBERADO) return 'No se puede tocar ninguno, porque el bloque está liberado.';
  if (esNegativo(valor)) return 'No se puede tocar ninguno, porque son zona roja.';
  return valor === 1
    ? 'Solo se puede tocar el primer byte de su grupo.'
    : `Solo se pueden tocar los ${String(valor)} primeros bytes de su grupo.`;
}

const de = { partes: [], relaciones: [] } as const;

function piezasDeMemoria(montaje: Montaje): readonly PiezaViva[] {
  const tramos = tramosDe(montaje);
  const granoVivo = (padre: string, grano: number): PiezaViva => {
    const principio = direccionDe(montaje, grano * GRANO);
    return {
      ...de,
      id: idDeGrano(montaje, grano),
      padre,
      nombre: `Los ocho bytes desde ${principio.toString(16)}`,
      valor: `de ${hexadecimal(principio)} a ${hexadecimal(principio + GRANO - 1)}`,
      explicacion: 'Ocho bytes seguidos que empiezan en un múltiplo de ocho. La sombra los describe con uno.',
    };
  };
  const tramoVivo = ({ id, bloque, granos }: Tramo): PiezaViva => ({
    id,
    padre: 'memoria',
    nombre:
      bloque === null
        ? `La zona roja ${id.replace('zona-roja-', '')}`
        : `El bloque \`${nombreDeBloque(bloque)}\``,
    valor: bloque === null ? cuantos(granos.length * GRANO) : estadoDelBloque(montaje, bloque),
    explicacion:
      bloque === null
        ? 'Bytes que no son de nadie. AddressSanitizer los reserva para que quien se salga de un bloque caiga aquí.'
        : `Los ${cuantos(montaje.bytes)} que pidió un \`malloc\`.`,
    partes: granos.map((grano) => idDeGrano(montaje, grano)),
    relaciones: [],
  });
  return [
    {
      ...de,
      id: 'memoria',
      padre: null,
      nombre: 'La memoria del programa',
      valor: `${String(montaje.bloques)} bloques de ${cuantos(montaje.bytes)}`,
      explicacion: 'Bloques pedidos uno detrás de otro, cada uno con su zona roja delante.',
      partes: tramos.map(({ id }) => id),
    },
    ...tramos.flatMap((tramo) => [
      tramoVivo(tramo),
      ...tramo.granos.map((grano) => granoVivo(tramo.id, grano)),
    ]),
  ];
}

function estadoDelBloque({ vida }: Montaje, bloque: number): string {
  if (bloque > 0 || vida === 'vivo') return 'vivo';
  return vida === 'en-cuarentena' ? 'liberado, en cuarentena' : 'liberado y entregado a otro';
}

function piezasDeSombra(montaje: Montaje, calculado: Calculado, acceso: Acceso): readonly PiezaViva[] {
  const mirado = Math.floor(acceso.desde / GRANO);
  const bytes = granosDe(montaje).map((grano): PiezaViva => {
    const valor = valorDeSombra(montaje, grano * GRANO);
    const describe: RelacionViva = {
      tipo: 'describe',
      hacia: idDeGrano(montaje, grano),
      explicacion: 'Dice cuántos de esos ocho bytes se pueden tocar.',
    };
    return {
      ...de,
      id: idDeSombra(montaje, grano),
      padre: 'sombra',
      nombre: `La sombra del grupo ${String(orden(montaje, grano))}`,
      valor: `${enByte(valor)}${grano === mirado && calculado.valor !== null ? ', leído' : ''}`,
      explicacion: `Está en ${hexadecimal(direccionDeSombra(direccionDe(montaje, grano * GRANO)))}. ${decirValor(valor)}`,
      relaciones: [describe],
    };
  });
  return [
    {
      ...de,
      id: 'sombra',
      padre: null,
      nombre: 'La memoria sombra',
      valor: cuantos(bytes.length),
      explicacion:
        'Un byte por cada ocho de la memoria. La escriben `malloc` y `free`, y la lee cada acceso.',
      partes: bytes.map(({ id }) => id),
    },
    ...bytes,
  ];
}

function piezasDeCuenta(montaje: Montaje, acceso: Acceso, calculado: Calculado): readonly PiezaViva[] {
  const direccion = direccionDe(montaje, acceso.desde);
  const { sombra } = calculado;
  const partes: readonly PiezaViva[] = [
    {
      ...de,
      id: 'cuenta/direccion',
      padre: 'cuenta',
      nombre: 'La dirección del acceso',
      valor: hexadecimal(direccion),
      explicacion: 'La del primer byte que se toca.',
    },
    {
      ...de,
      id: 'cuenta/entre-ocho',
      padre: 'cuenta',
      nombre: 'Entre ocho',
      valor: sombra === null ? 'sin calcular' : hexadecimal(sombra - DESPLAZAMIENTO),
      explicacion: 'Tres bits a la derecha, `>> 3`. Las ocho direcciones de un grupo dan el mismo número.',
    },
    {
      ...de,
      id: 'cuenta/sombra',
      padre: 'cuenta',
      nombre: 'Más el desplazamiento',
      valor: sombra === null ? 'sin calcular' : hexadecimal(sombra),
      explicacion: `Se suma ${hexadecimal(DESPLAZAMIENTO)}, el principio de la sombra en x86-64.`,
      relaciones:
        sombra === null
          ? []
          : [
              {
                tipo: 'apunta',
                hacia: idDeSombra(montaje, Math.floor(acceso.desde / GRANO)),
                explicacion: 'Es la dirección de este byte de sombra.',
              },
            ],
    },
  ];
  return [
    {
      ...de,
      id: 'cuenta',
      padre: null,
      nombre: 'La cuenta',
      valor: sombra === null ? 'por hacer' : 'hecha',
      explicacion: 'De la dirección del acceso a la de su sombra: `(dirección >> 3) + 0x7fff8000`.',
      partes: partes.map(({ id }) => id),
    },
    ...partes,
  ];
}

function piezaDelAcceso(montaje: Montaje, { desde, tamano }: Acceso): PiezaViva {
  return {
    ...de,
    id: 'acceso',
    padre: null,
    nombre: 'El acceso',
    valor: `${cuantos(tamano)} desde \`a ${desde < 0 ? '-' : '+'} ${String(Math.abs(desde))}\``,
    explicacion: 'Lo que el programa está a punto de leer o escribir. La comprobación va justo delante.',
    relaciones: [
      {
        tipo: 'apunta',
        hacia: idDeGrano(montaje, Math.floor(desde / GRANO)),
        explicacion: 'El primer byte que toca está en este grupo.',
      },
    ],
  };
}

function piezaDelVeredicto(montaje: Montaje, acceso: Acceso, { avisa, contrastado }: Calculado): PiezaViva {
  const bien = avisa === esUnError(montaje, acceso);
  const dicho = avisa === null ? 'por decidir' : avisa ? 'avisa' : 'deja pasar';
  return {
    ...de,
    id: 'veredicto',
    padre: null,
    nombre: 'El veredicto',
    valor: contrastado ? `${dicho}, y ${bien ? 'acierta' : 'se equivoca'}` : dicho,
    explicacion: 'Lo que decide AddressSanitizer. Al final se compara con lo que dicen las reglas de C.',
  };
}

export function piezasDe(
  montaje: Montaje,
  acceso: Acceso,
  calculado: Calculado,
): ReadonlyMap<string, PiezaViva> {
  const piezas = [
    ...piezasDeMemoria(montaje),
    ...piezasDeSombra(montaje, calculado, acceso),
    piezaDelAcceso(montaje, acceso),
    ...piezasDeCuenta(montaje, acceso, calculado),
    piezaDelVeredicto(montaje, acceso, calculado),
  ];
  return new Map(piezas.map((pieza) => [pieza.id, pieza]));
}
