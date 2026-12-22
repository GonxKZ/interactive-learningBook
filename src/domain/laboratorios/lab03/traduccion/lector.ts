/** Lo que cambia el lector con sus manos: la dirección que está mirando y los bits de las tablas. */
import type { Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { hex } from '../comun/direcciones.ts';
import { esCanonica, LINEAS_POR_TABLA, tieneBit } from './arquitecturas.ts';
import type { Arquitectura } from './arquitecturas.ts';
import { empezar, esDireccion, noProcede } from './atender.ts';
import { abiertaPor, arquitecturaDe, lineaEn, nivelesDeLasTablas } from './consultas.ts';
import type { AccionDeTraduccion, EstadoDeTraduccion, Orden, SucesoDeTraduccion } from './tipos.ts';

type Paso = Transicion<EstadoDeTraduccion, SucesoDeTraduccion>;

export interface Trozo {
  readonly id: string;
  readonly nombre: string;
  /** El primer bit y cuántos son. */
  readonly bit: number;
  readonly ancho: number;
}

/** En qué trozos parte una dirección esta arquitectura, de los bits altos a los bajos. */
export function trozosDe({ bitsVirtuales, niveles }: Arquitectura): readonly Trozo[] {
  return [
    { id: 'direccion/altos', nombre: 'Bits que sobran', bit: bitsVirtuales, ancho: 64 - bitsVirtuales },
    ...niveles.map(({ nombre, bit }, nivel) => ({
      id: `direccion/indice-${nivel}`,
      nombre: nombre.startsWith('Nivel')
        ? `Índice en la tabla de ${nombre.toLowerCase()}`
        : `Índice en la ${nombre}`,
      bit,
      ancho: 9,
    })),
    { id: 'direccion/desplazamiento', nombre: 'Desplazamiento', bit: 0, ancho: 12 },
  ];
}

export const valorDelTrozo = ({ bit, ancho }: Trozo, direccion: bigint): number =>
  Number(BigInt.asUintN(ancho, direccion >> BigInt(bit)));

/** Los índices, en decimal, que es como se numeran las líneas. El desplazamiento, también como se ve en la dirección. */
export const leerTrozo = (trozo: Trozo, direccion: bigint): string => {
  const valor = valorDelTrozo(trozo, direccion);
  switch (trozo.id) {
    case 'direccion/altos':
      return hex(valor);
    case 'direccion/desplazamiento':
      return `${numeroEscrito(valor)} (${hex(valor)})`;
    default:
      return numeroEscrito(valor);
  }
};

/** El lector mira otra dirección, del mismo proceso, y nadie la está usando. */
const conOtraDireccion = (estado: EstadoDeTraduccion, direccion: bigint): EstadoDeTraduccion => ({
  ...estado,
  direccion,
  mirada: { ...estado.mirada, enUnAcceso: false },
});

export function escribirDireccion(estado: EstadoDeTraduccion, direccion: bigint): Paso {
  return esDireccion(direccion)
    ? { estado: conOtraDireccion(estado, direccion), sucesos: [{ tipo: 'direccion-escrita', direccion }] }
    : noProcede(estado, 'direccion-imposible');
}

const esBit = (bit: number): boolean => Number.isSafeInteger(bit) && bit >= 0 && bit < 64;

export function cambiarBit(estado: EstadoDeTraduccion, bit: number): Paso {
  const arquitectura = arquitecturaDe(estado);
  const trozo = trozosDe(arquitectura).find((uno) => bit >= uno.bit && bit < uno.bit + uno.ancho);
  if (!esBit(bit) || trozo === undefined) return noProcede(estado, 'bit-imposible');
  const direccion = estado.direccion ^ (1n << BigInt(bit));
  const { id, nombre } = trozo;
  return {
    estado: conOtraDireccion(estado, direccion),
    sucesos: [
      {
        tipo: 'bit-cambiado',
        bit,
        direccion,
        trozo: { id, nombre, valor: leerTrozo(trozo, direccion) },
        canonica: esCanonica(arquitectura, direccion),
      },
    ],
  };
}

export function cambiarBitDeLinea(
  estado: EstadoDeTraduccion,
  { marco, linea, bit }: Extract<AccionDeTraduccion, { tipo: 'cambiar-bit-de-linea' }>,
): Paso {
  if (!esBit(bit)) return noProcede(estado, 'bit-imposible');
  const tabla = estado.tablas[marco];
  if (tabla === undefined || !Number.isSafeInteger(linea) || linea < 0 || linea >= LINEAS_POR_TABLA) {
    return noProcede(estado, 'sin-tabla');
  }
  const valor = lineaEn(estado.tablas, marco, linea) ^ (1n << BigInt(bit));
  const retocado = {
    ...estado,
    retocadas: true,
    tablas: { ...estado.tablas, [marco]: { ...tabla, [linea]: valor } },
  };
  const abierta = abiertaPor(retocado, marco);
  return {
    estado: retocado,
    sucesos: [
      {
        tipo: 'linea-retocada',
        marco,
        linea,
        nivel: nivelesDeLasTablas(estado).get(marco) ?? 0,
        bit,
        encendido: tieneBit(valor, bit),
        seVe: abierta?.laSuya === linea || abierta?.vecinas.includes(linea) === true,
      },
    ],
  };
}

export function mandar(estado: EstadoDeTraduccion, orden: Orden): Paso {
  const nucleo = estado.nucleos[orden.nucleo];
  if (nucleo === undefined) return noProcede(estado, 'nucleo-desconocido');
  return nucleo.tarea === null ? empezar(estado, orden) : noProcede(estado, 'a-medias');
}
