import { campoRd, campoRn, campoSf, codigo, conCero, CONDICIONES, SE_CUMPLE } from './aarch64-palabra.ts';
import type { Escrita, Palabra } from './aarch64-palabra.ts';
import { campo, conSigno, de, direccionEn, hexadecimal } from './bits.ts';
import { enFrase, saltaSi } from './frases.ts';
import type { Campo } from './tipos.ts';

/** AArch64: saltos, llamadas y las pocas instrucciones sueltas que salen en programas corrientes. */

const SUELTAS = new Map<number, readonly [string, string]>([
  [0xd503201f, ['nop', 'No hace nada']],
  [0xd503203f, ['yield', 'Avisa de que está esperando y otro hilo puede aprovechar']],
  [0xd5033bbf, ['dmb ish', 'Los accesos a memoria de antes se ven antes que los de después']],
  [0xd50339bf, ['dmb ishld', 'Las lecturas de antes se hacen antes que los accesos de después']],
  [0xd5033fdf, ['isb', 'Vuelve a leer las instrucciones que siguen']],
]);

const hasta = ({ direccion }: Palabra, distancia: number): string =>
  hexadecimal(direccionEn(direccion, distancia * 4));
const campoDistancia = ({ c }: Palabra, alto: number, bajo: number, distancia: number): Campo =>
  c(
    'inmediato',
    'Inmediato',
    alto,
    bajo,
    `Vale ${enFrase(distancia)}: a cuántas instrucciones de aquí está el destino.`,
  );

function saltoFijo(palabra: Palabra): Escrita {
  const { p, c } = palabra;
  const enlaza = p(31, 31) === 1;
  const distancia = conSigno(p(25, 0), 26);
  const destino = hasta(palabra, distancia);
  return {
    texto: `${enlaza ? 'bl' : 'b'} ${destino}`,
    hace: enlaza
      ? `Guarda en x30 la dirección de la instrucción siguiente y salta a ${destino}`
      : `Salta a la dirección ${destino}`,
    campos: [
      c(
        'op',
        '¿Guarda por dónde iba?',
        31,
        31,
        enlaza ? 'Un 1: guarda en x30 a dónde hay que volver.' : 'Un 0: salta y ya está.',
      ),
      codigo(palabra, 'codigo', 30, 26),
      campoDistancia(palabra, 25, 0, distancia),
    ],
  };
}

function saltoCondicional(palabra: Palabra): Escrita {
  const { p, c } = palabra;
  const distancia = conSigno(p(23, 5), 19);
  const condicion = de(SE_CUMPLE, p(3, 0));
  const destino = hasta(palabra, distancia);
  return {
    texto: `b.${de(CONDICIONES, p(3, 0))} ${destino}`,
    hace: saltaSi(destino, condicion),
    campos: [
      codigo(palabra, 'codigo', 31, 24),
      campoDistancia(palabra, 23, 5, distancia),
      codigo(palabra, 'cero', 4, 4, 'Siempre 0.'),
      c('condicion', 'Condición', 3, 0, `Salta si ${condicion}.`),
    ],
  };
}

function saltoSiCero(palabra: Palabra): Escrita {
  const { p, c } = palabra;
  const t = conCero(p(4, 0), p(31, 31) === 1);
  const distancia = conSigno(p(23, 5), 19);
  const siNoEsCero = p(24, 24) === 1;
  const destino = hasta(palabra, distancia);
  return {
    texto: `${siNoEsCero ? 'cbnz' : 'cbz'} ${t}, ${destino}`,
    hace: saltaSi(destino, siNoEsCero ? `${t} no es 0` : `${t} es 0`),
    campos: [
      campoSf(palabra),
      codigo(palabra, 'codigo', 30, 25),
      c('op', 'Condición', 24, 24, siNoEsCero ? 'Un 1: salta si no es cero.' : 'Un 0: salta si es cero.'),
      campoDistancia(palabra, 23, 5, distancia),
      campoRd(palabra, t, 'Registro que mira'),
    ],
  };
}

function saltoSegunBit(palabra: Palabra): Escrita {
  const { p, c, bytes } = palabra;
  const cual = p(31, 31) * 32 + p(23, 19);
  const t = conCero(p(4, 0), cual > 31);
  const distancia = conSigno(p(18, 5), 14);
  const siEsUno = p(24, 24) === 1;
  const destino = hasta(palabra, distancia);
  return {
    texto: `${siEsUno ? 'tbnz' : 'tbz'} ${t}, #${cual}, ${destino}`,
    hace: saltaSi(destino, `el bit ${cual} de ${t} es ${siEsUno ? 1 : 0}`),
    campos: [
      campo(
        bytes,
        'bit',
        'Qué bit mira',
        [
          [31, 31],
          [23, 19],
        ],
        `El ${cual}.`,
      ),
      codigo(palabra, 'codigo', 30, 25),
      c(
        'op',
        'Condición',
        24,
        24,
        siEsUno ? 'Un 1: salta si el bit es uno.' : 'Un 0: salta si el bit es cero.',
      ),
      campoDistancia(palabra, 18, 5, distancia),
      campoRd(palabra, t, 'Registro que mira'),
    ],
  };
}

function aviso(palabra: Palabra): Escrita | null {
  const { p, c } = palabra;
  const numero = p(20, 5);
  const esServicio = p(23, 21) === 0 && p(4, 0) === 1;
  if (!esServicio && !(p(23, 21) === 1 && p(4, 0) === 0)) return null;
  return {
    texto: `${esServicio ? 'svc' : 'brk'} #${numero === 0 ? '0' : hexadecimal(BigInt(numero))}`,
    hace: esServicio ? 'Pide un servicio al sistema operativo' : 'Se detiene y avisa al depurador',
    campos: [
      codigo(palabra, 'codigo', 31, 21),
      c(
        'inmediato',
        'Inmediato',
        20,
        5,
        `Vale ${numero}. El procesador no lo usa: se lo deja a quien atienda el aviso.`,
      ),
      codigo(palabra, 'codigo-2', 4, 0, 'Completa el código de operación.'),
    ],
  };
}

function saltoARegistro(palabra: Palabra): Escrita | null {
  const { p } = palabra;
  const cual = p(22, 21);
  if (p(24, 23) !== 0 || cual === 3 || p(20, 10) !== 0b11111000000 || p(4, 0) !== 0) return null;
  const nombre = de(['br', 'blr', 'ret'], cual);
  const n = conCero(p(9, 5), true);
  const frases = [
    `Salta a la dirección que hay en ${n}`,
    `Guarda en x30 la dirección de la instrucción siguiente y salta a la que hay en ${n}`,
    `Vuelve: salta a la dirección guardada en ${n}`,
  ];
  return {
    texto: nombre === 'ret' && n === 'x30' ? 'ret' : `${nombre} ${n}`,
    hace: de(frases, cual),
    campos: [
      codigo(palabra, 'codigo', 31, 23),
      codigo(palabra, 'opc', 22, 21, `Elige ${nombre}.`),
      codigo(palabra, 'fijo', 20, 10, 'Los mismos bits en las tres.'),
      campoRn(palabra, n, 'Registro con la dirección'),
      codigo(palabra, 'ceros', 4, 0, 'Siempre cero.'),
    ],
  };
}

export function saltos(palabra: Palabra): Escrita | null {
  const { p, entera } = palabra;
  const suelta = SUELTAS.get(entera);
  if (suelta !== undefined) {
    const [texto, hace] = suelta;
    return {
      texto,
      hace,
      campos: [codigo(palabra, 'codigo', 31, 0, 'Los 32 bits son el código de operación.')],
    };
  }
  if (p(30, 26) === 0b00101) return saltoFijo(palabra);
  if (p(31, 24) === 0b01010100 && p(4, 4) === 0) return saltoCondicional(palabra);
  if (p(30, 25) === 0b011010) return saltoSiCero(palabra);
  if (p(30, 25) === 0b011011) return saltoSegunBit(palabra);
  if (p(31, 24) === 0b11010100) return aviso(palabra);
  return p(31, 25) === 0b1101011 ? saltoARegistro(palabra) : null;
}
