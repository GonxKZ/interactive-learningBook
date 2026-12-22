/** Las piezas del visor: la tira con sus dieciséis bytes y las ocho maneras de leerla. */
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import type { EstadoDelVisor, Lectura } from './estado.ts';
import { LARGO, LECTURAS } from './estado.ts';
import { alcance, enBytes, esTexto, leer, nombreDe, valorDe } from './lecturas.ts';
import { enHexadecimal, pesoDeByte, TAMANOS } from './numeros.ts';
import { puntoDe, visible } from './texto.ts';

export const PIEZAS_PRINCIPALES = ['tira', 'lecturas'] as const;

const conMayuscula = (texto: string): string => texto.charAt(0).toUpperCase() + texto.slice(1);

function laTira({ bytes }: EstadoDelVisor): PiezaViva {
  return {
    id: 'tira',
    padre: null,
    nombre: 'La memoria',
    valor: bytes.map(enHexadecimal).join(' '),
    explicacion: 'Dieciséis bytes seguidos, del 0 al 15. En ninguno pone de qué tipo es.',
    termino: 'byte',
    partes: bytes.map((_, lugar) => `tira/byte-${lugar}`),
    relaciones: [
      { tipo: 'alimenta', hacia: 'lecturas', explicacion: 'De estos bytes salen todas las lecturas.' },
    ],
  };
}

function papelEnElTexto(estado: EstadoDelVisor, como: 'latin-1' | 'utf-8', lugar: number): string | null {
  const leido = leer(estado, como);
  if (leido.clase !== 'texto') return null;
  if (leido.error?.lugar === lugar) return `La lectura se para aquí, porque ${leido.error.motivo}.`;
  const suyo = leido.caracteres.find(({ desde, cuantos }) => lugar >= desde && lugar < desde + cuantos);
  if (suyo === undefined) return null;
  const nombre = `«${visible(suyo.texto)}», ${puntoDe(suyo.texto)}`;
  if (como === 'latin-1') return `En Latin-1 es ${nombre}.`;
  if (suyo.cuantos === 1) return `Es ${nombre}, entera.`;
  return suyo.desde === lugar
    ? `Empieza ${nombre}, que ocupa ${suyo.cuantos} bytes.`
    : `Sigue a «${visible(suyo.texto)}».`;
}

/** Qué hace un byte en la lectura que está puesta, y por cuánto se multiplica si es un entero. */
function papel(
  estado: EstadoDelVisor,
  lugar: number,
): { readonly texto: string; readonly peso: string | null } {
  const { como, cursor, orden } = estado;
  const sinPeso = (texto: string) => ({ texto, peso: null });
  const lejos = sinPeso('Esta lectura no llega hasta aquí.');
  if (esTexto(como)) return sinPeso(papelEnElTexto(estado, como, lugar) ?? lejos.texto);
  if (lugar < cursor || lugar >= cursor + alcance(estado, como)) return lejos;
  if (como === 'f32' || como === 'f64') {
    return sinPeso(
      'Forma parte del número con decimales. Aquí los bits se reparten entre signo, exponente y fracción.',
    );
  }
  const peso = pesoDeByte(lugar - cursor, TAMANOS[como], orden);
  return { texto: `En esta lectura se multiplica por ${peso}.`, peso };
}

function unByte(estado: EstadoDelVisor, lugar: number): PiezaViva | null {
  const byte = estado.bytes[lugar];
  if (byte === undefined) return null;
  const { texto, peso } = papel(estado, lugar);
  const { como, cursor } = estado;
  const seUsa = lugar >= cursor && lugar < cursor + alcance(estado, como);
  return {
    id: `tira/byte-${lugar}`,
    padre: 'tira',
    nombre: `Byte ${lugar}`,
    valor: enHexadecimal(byte),
    explicacion: texto,
    termino: 'byte',
    cifras: [
      { nombre: 'en decimal', valor: String(byte), categoria: 'norma' },
      ...(peso === null ? [] : [{ nombre: 'peso', valor: peso, categoria: 'norma' } as const]),
    ],
    partes: [],
    relaciones: seUsa
      ? [{ tipo: 'alimenta', hacia: `lecturas/${como}`, explicacion: 'Es uno de los bytes de esta lectura.' }]
      : [],
  };
}

function lasLecturas(estado: EstadoDelVisor): PiezaViva {
  const { como } = estado;
  return {
    id: 'lecturas',
    padre: null,
    nombre: 'Lo que se lee',
    valor: `${conMayuscula(nombreDe(como))}: ${valorDe(leer(estado, como))}`,
    explicacion: `Ocho maneras de leer los mismos bytes desde el ${estado.cursor}. Ninguna es más cierta que las demás.`,
    partes: LECTURAS.map((lectura) => `lecturas/${lectura}`),
    relaciones: [],
  };
}

function loQueHayQueSaber(estado: EstadoDelVisor, como: Lectura): string {
  const leido = leer(estado, como);
  if (leido.clase === 'no-cabe') {
    return `Hacen falta ${leido.faltan} bytes y desde el cursor solo quedan ${leido.quedan}.`;
  }
  if (leido.clase === 'texto') {
    if (leido.error !== null) return `El byte ${leido.error.lugar} ${leido.error.motivo}.`;
    const fin = 'El texto acaba en el primer byte a cero.';
    if (como === 'latin-1') return `Cada byte es una letra. ${fin}`;
    const puntos = leido.caracteres.length;
    return `${enBytes(leido.cuantos)} y ${puntos} ${puntos === 1 ? 'punto' : 'puntos'} de código. ${fin}`;
  }
  if (como === 'f32' || como === 'f64') {
    return `El tipo \`${como === 'f32' ? 'float' : 'double'}\` de C, leído en ${estado.orden}-endian.`;
  }
  return leido.conSigno === null ? 'Con signo o sin él vale lo mismo.' : `Con signo sería ${leido.conSigno}.`;
}

function unaLectura(estado: EstadoDelVisor, como: Lectura): PiezaViva {
  return {
    id: `lecturas/${como}`,
    padre: 'lecturas',
    nombre: conMayuscula(nombreDe(como)),
    valor: valorDe(leer(estado, como)),
    explicacion: loQueHayQueSaber(estado, como),
    ...(como === 'utf-8' ? { termino: 'utf-8' } : {}),
    partes: [],
    relaciones: [],
  };
}

export function examinar(estado: EstadoDelVisor, id: string): PiezaViva | null {
  if (id === 'tira') return laTira(estado);
  if (id === 'lecturas') return lasLecturas(estado);
  const lectura = LECTURAS.find((cual) => id === `lecturas/${cual}`);
  if (lectura !== undefined) return unaLectura(estado, lectura);
  const lugar = Array.from({ length: LARGO }, (_, i) => i).find((i) => id === `tira/byte-${i}`);
  return lugar === undefined ? null : unByte(estado, lugar);
}
