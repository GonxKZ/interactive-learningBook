/** Lo que el lector puede señalar: el número con sus trozos, los bytes que se mandan, lo leído y lo que ocuparía fijo. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { cuantosBytes, enHexadecimal, loLeido, pendientes, queEra, sigue, trozoDe } from './motor.ts';
import type { Estado } from './motor.ts';
import { escrito } from './relato.ts';

export const piezas = (): readonly IdPieza[] => ['numero', 'mensaje', 'leido', 'fijo'];

const bytesEscritos = (cuantos: number): string => (cuantos === 1 ? '1 byte' : `${String(cuantos)} bytes`);
const lista = (cuantos: number, prefijo: string): readonly IdPieza[] =>
  Array.from({ length: cuantos }, (_, lugar) => `${prefijo}/${String(lugar)}`);

function comoViaja({ configuracion: { numero, como }, bits }: Estado): string {
  const enBinario = `En binario es \`${bits}\`.`;
  if (como === 'sint32')
    return `ZigZag lo cambia por el ${escrito(BigInt(`0b${bits}`).toString())}. ${enBinario}`;
  if (numero.startsWith('-'))
    return `Se alarga a 64 bits, y en complemento a dos casi todos son unos: \`${bits}\`.`;
  return enBinario;
}

function numero(estado: Estado): PiezaViva {
  return {
    id: 'numero',
    padre: null,
    nombre: 'El número',
    valor: escrito(estado.configuracion.numero),
    explicacion: `${comoViaja(estado)} Se corta en trozos de siete bits, empezando por los de abajo.`,
    cifras: [{ nombre: 'Bits', valor: String(estado.bits.length), categoria: 'implementacion' }],
    partes: lista(cuantosBytes(estado), 'trozo'),
    relaciones: [],
  };
}

function trozo(estado: Estado, lugar: number): PiezaViva {
  const { bits, bytes } = estado;
  const [desde, hasta] = [7 * lugar, Math.min(7 * lugar + 6, bits.length - 1)];
  const faltan = 7 * lugar + 7 - bits.length;
  const haSalido = lugar < bytes.length;
  return {
    id: `trozo/${String(lugar)}`,
    padre: 'numero',
    nombre: desde === hasta ? `El bit ${String(desde)}` : `Los bits del ${String(desde)} al ${String(hasta)}`,
    valor: trozoDe(estado, lugar),
    explicacion: `${haSalido ? 'Ya va en su byte.' : 'Todavía no ha salido.'}${
      faltan > 0
        ? ` No llega a siete bits, y en el byte se le ${faltan === 1 ? 'pone un cero' : `ponen ${String(faltan)} ceros`} delante.`
        : ''
    }`,
    partes: [],
    relaciones: haSalido
      ? [
          {
            tipo: 'transforma',
            hacia: `byte/${String(lugar)}`,
            explicacion: 'Son los siete bits de abajo de ese byte.',
          },
        ]
      : [],
  };
}

function mensaje({ bytes }: Estado): PiezaViva {
  return {
    id: 'mensaje',
    padre: null,
    nombre: 'Lo que se manda',
    valor: bytes.length === 0 ? 'nada todavía' : bytesEscritos(bytes.length),
    explicacion:
      'Va delante lo de menos peso. Para saber dónde acaba hay que mirar el primer bit de cada byte hasta dar con un 0.',
    partes: lista(bytes.length, 'byte'),
    relaciones: [],
  };
}

function byte({ bytes, leidos }: Estado, lugar: number): PiezaViva | null {
  const suyo = bytes[lugar];
  if (suyo === undefined) return null;
  const haySiguiente = lugar + 1 < bytes.length;
  return {
    id: `byte/${String(lugar)}`,
    padre: 'mensaje',
    nombre: `El byte ${String(lugar + 1)}`,
    valor: enHexadecimal(suyo),
    explicacion: `${
      sigue(suyo)
        ? 'Su primer bit es un 1: detrás viene otro.'
        : 'Su primer bit es un 0: es el último del número.'
    } Los otros siete son \`${(suyo % 128).toString(2).padStart(7, '0')}\`.${lugar < leidos ? ' Ya se ha leído.' : ''}`,
    partes: [],
    relaciones:
      sigue(suyo) && haySiguiente
        ? [
            {
              tipo: 'apunta',
              hacia: `byte/${String(lugar + 1)}`,
              explicacion: 'El 1 de delante dice que el número sigue ahí.',
            },
          ]
        : [],
  };
}

function leido(estado: Estado): PiezaViva {
  const { bytes, leidos, configuracion } = estado;
  const suma = loLeido(estado);
  const acabado = leidos > 0 && leidos === bytes.length && pendientes(estado) === '';
  return {
    id: 'leido',
    padre: null,
    nombre: 'Lo leído',
    valor:
      leidos === 0 ? 'nada todavía' : escrito((acabado ? queEra(suma, configuracion.como) : suma).toString()),
    explicacion: acabado
      ? 'Es el número que se escribió.'
      : 'De cada byte se quita el primer bit, y los otros siete se ponen encima de los que ya había.',
    partes: [],
    relaciones: [],
  };
}

function fijo({ configuracion: { numero: texto, como } }: Estado): PiezaViva {
  const valor = BigInt(texto);
  const cuantos = como === 'uint64' && valor >= 2n ** 32n ? 8 : 4;
  const tipo = como === 'uint64' ? `fixed${String(8 * cuantos)}` : 'sfixed32';
  const suyos = Array.from({ length: cuantos }, (_, lugar) =>
    enHexadecimal(Number(BigInt.asUintN(8 * cuantos, valor) >> BigInt(8 * lugar)) % 256),
  );
  return {
    id: 'fijo',
    padre: null,
    nombre: `Con \`${tipo}\``,
    valor: `${bytesEscritos(cuantos)}: ${enGrupos(suyos)}`,
    explicacion: `Un \`${tipo}\` ocupa siempre lo mismo, valga lo que valga el número.`,
    partes: [],
    relaciones: [],
  };
}
const enGrupos = (suyos: readonly string[]): string => suyos.join(' ');

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const [, clase, cual] = /^(trozo|byte)\/(0|[1-9]\d*)$/u.exec(id) ?? [];
  if (clase === 'trozo') return Number(cual) < cuantosBytes(estado) ? trozo(estado, Number(cual)) : null;
  if (clase === 'byte') return byte(estado, Number(cual));
  switch (id) {
    case 'numero':
      return numero(estado);
    case 'mensaje':
      return mensaje(estado);
    case 'leido':
      return leido(estado);
    case 'fijo':
      return fijo(estado);
    default:
      return null;
  }
}
