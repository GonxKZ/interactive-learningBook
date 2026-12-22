import {
  anotando,
  campoRd,
  campoRm,
  campoRn,
  campoS,
  campoSf,
  codigo,
  compara,
  conCero,
  CONDICIONES,
  conPila,
  elNumero,
  SE_CUMPLE,
} from './aarch64-palabra.ts';
import type { Escrita, Palabra } from './aarch64-palabra.ts';
import { de } from './bits.ts';
import { conMatices, cuenta } from './frases.ts';
import type { Cuenta } from './frases.ts';
import type { Campo } from './tipos.ts';

/** AArch64: las cuentas entre registros. */

const DESPLAZAMIENTOS = ['lsl', 'lsr', 'asr', 'ror'];
const HACIA = ['a la izquierda', 'a la derecha', 'a la derecha con signo', 'a la derecha, en círculo'];

interface Segundo {
  readonly texto: string;
  readonly frase: string;
  readonly tipo: Campo;
  readonly cuantos: Campo;
}

/** El segundo registro, que se puede desplazar de camino a la cuenta: «x2, lsl #3». */
function desplazado({ p, c }: Palabra, doble: boolean): Segundo {
  const m = conCero(p(20, 16), doble);
  const tipo = p(23, 22);
  const cuantos = p(15, 10);
  const campos = {
    tipo: c('desplaza', 'Hacia dónde se desplaza', 23, 22, `Con ${de(DESPLAZAMIENTOS, tipo)}.`),
    cuantos: c('inmediato', 'Cuántos bits se desplaza', 15, 10, `Vale ${cuantos}.`),
  };
  if (tipo === 0 && cuantos === 0) return { texto: m, frase: m, ...campos };
  const texto = `${m}, ${de(DESPLAZAMIENTOS, tipo)} #${cuantos}`;
  if (tipo === 0) return { texto, frase: `${2n ** BigInt(cuantos)}·${m}`, ...campos };
  return {
    texto,
    frase: `${m} (movido ${cuantos === 1 ? '1 bit' : `${cuantos} bits`} ${de(HACIA, tipo)})`,
    ...campos,
  };
}

const LOGICAS = ['and', 'orr', 'eor', 'ands'];
const NEGADAS = ['bic', 'orn', 'eon', 'bics'];
const CUENTAS_LOGICAS: readonly Cuenta[] = ['y', 'o', 'o-exclusiva', 'y'];
const CUENTAS_NEGADAS: readonly Cuenta[] = ['y-no', 'o-no', 'o-exclusiva-no', 'y-no'];

function logica(palabra: Palabra): Escrita | null {
  const { p } = palabra;
  const doble = p(31, 31) === 1;
  if (!doble && p(15, 15) === 1) return null;
  const opcion = p(30, 29);
  const niega = p(21, 21) === 1;
  const d = conCero(p(4, 0), doble);
  const n = conCero(p(9, 5), doble);
  const segundo = desplazado(palabra, doble);
  const nombre = de(niega ? NEGADAS : LOGICAS, opcion);
  const campos = [
    campoSf(palabra),
    codigo(palabra, 'opc', 30, 29, `Elige ${nombre}.`),
    codigo(palabra, 'codigo', 28, 24),
    segundo.tipo,
    codigo(
      palabra,
      'n',
      21,
      21,
      niega ? 'Un 1: da la vuelta a los bits del segundo.' : 'Un 0: usa el segundo tal cual.',
    ),
    campoRm(palabra, conCero(p(20, 16), doble)),
    segundo.cuantos,
    campoRn(palabra, n),
    campoRd(palabra, d),
  ];
  if (opcion === 1 && p(9, 5) === 31) {
    if (niega)
      return {
        texto: `mvn ${d}, ${segundo.texto}`,
        hace: `Pone en ${d} los bits de ${segundo.frase} al revés`,
        campos,
      };
    if (!segundo.texto.includes(',')) {
      return { texto: `mov ${d}, ${segundo.texto}`, hace: `Copia ${segundo.texto} en ${d}`, campos };
    }
  }
  if (opcion === 3 && !niega && p(4, 0) === 31) {
    return {
      texto: `tst ${n}, ${segundo.texto}`,
      hace: `Hace la Y lógica de ${n} y ${segundo.frase}, y solo anota en las banderas cómo ha salido`,
      campos,
    };
  }
  const cual = (niega ? CUENTAS_NEGADAS : CUENTAS_LOGICAS)[opcion] ?? 'y';
  return {
    texto: `${nombre} ${d}, ${n}, ${segundo.texto}`,
    hace: anotando(opcion === 3, cuenta(cual, d, n, segundo.frase)),
    campos,
  };
}

const camposDeSuma = (palabra: Palabra): readonly Campo[] => [
  campoSf(palabra),
  palabra.c('op', 'Código de operación', 30, 30, palabra.p(30, 30) === 1 ? 'Un 1: resta.' : 'Un 0: suma.'),
  campoS(palabra),
  codigo(palabra, 'codigo', 28, 24),
];

const EXTENSIONES = 'uxtb uxth uxtw uxtx sxtb sxth sxtw sxtx'.split(' ');

/** Suma o resta un registro que antes se alarga: «add x0, x1, w2, sxtw #2». */
function sumaAlargada(palabra: Palabra): Escrita | null {
  const { p, c } = palabra;
  const doble = p(31, 31) === 1;
  const resta = p(30, 30) === 1;
  const banderas = p(29, 29) === 1;
  const extension = p(15, 13);
  const escala = p(12, 10);
  if (p(23, 22) !== 0 || escala > 4) return null;
  const m = conCero(p(20, 16), doble && p(14, 13) === 3);
  const n = conPila(p(9, 5), doble);
  const d = banderas ? conCero(p(4, 0), doble) : conPila(p(4, 0), doble);
  // Con el puntero de pila de por medio, la extensión que no alarga nada se escribe «lsl» o se calla.
  const conPuntero = p(9, 5) === 31 || (!banderas && p(4, 0) === 31);
  const entera = conPuntero && extension === (doble ? 3 : 2);
  const nombre = entera ? 'lsl' : de(EXTENSIONES, extension);
  const cola = entera && escala === 0 ? '' : `, ${nombre}${escala === 0 ? '' : ` #${escala}`}`;
  const veces = `${escala === 0 ? '' : `${2 ** escala}·`}${m}`;
  const campos = [
    ...camposDeSuma(palabra),
    codigo(palabra, 'codigo-2', 23, 21, 'Dicen que el segundo registro se alarga antes de usarlo.'),
    campoRm(palabra, m),
    c('extension', 'Cómo se alarga', 15, 13, entera ? 'Se usa entero.' : `Con ${nombre}.`),
    c('inmediato', 'Cuántos bits se desplaza', 12, 10, `Vale ${escala}.`),
    campoRn(palabra, n),
    campoRd(palabra, d),
  ];
  if (banderas && p(4, 0) === 31) {
    return { texto: `${resta ? 'cmp' : 'cmn'} ${n}, ${m}${cola}`, hace: compara(resta, n, veces), campos };
  }
  return {
    texto: `${resta ? 'sub' : 'add'}${banderas ? 's' : ''} ${d}, ${n}, ${m}${cola}`,
    hace: anotando(banderas, cuenta(resta ? 'resta' : 'suma', d, n, veces)),
    campos,
  };
}

function suma(palabra: Palabra): Escrita | null {
  const { p } = palabra;
  if (p(21, 21) === 1) return sumaAlargada(palabra);
  const doble = p(31, 31) === 1;
  const resta = p(30, 30) === 1;
  const banderas = p(29, 29) === 1;
  if (p(23, 22) === 3 || (!doble && p(15, 15) === 1)) return null;
  const d = conCero(p(4, 0), doble);
  const n = conCero(p(9, 5), doble);
  const segundo = desplazado(palabra, doble);
  const campos = [
    ...camposDeSuma(palabra),
    segundo.tipo,
    codigo(palabra, 'codigo-2', 21, 21, 'Un 0: el segundo registro se usa desplazado, sin alargar.'),
    campoRm(palabra, conCero(p(20, 16), doble)),
    segundo.cuantos,
    campoRn(palabra, n),
    campoRd(palabra, d),
  ];
  const s = banderas ? 's' : '';
  if (banderas && p(4, 0) === 31) {
    return {
      texto: `${resta ? 'cmp' : 'cmn'} ${n}, ${segundo.texto}`,
      hace: compara(resta, n, segundo.frase),
      campos,
    };
  }
  if (resta && p(9, 5) === 31) {
    return {
      texto: `neg${s} ${d}, ${segundo.texto}`,
      hace: anotando(banderas, `Pone en ${d} el valor de ${segundo.frase} con el signo cambiado`),
      campos,
    };
  }
  return {
    texto: `${resta ? 'sub' : 'add'}${s} ${d}, ${n}, ${segundo.texto}`,
    hace: anotando(banderas, cuenta(resta ? 'resta' : 'suma', d, n, segundo.frase)),
    campos,
  };
}

function conAcarreo(palabra: Palabra): Escrita | null {
  const { p } = palabra;
  if (p(15, 10) !== 0) return null;
  const doble = p(31, 31) === 1;
  const resta = p(30, 30) === 1;
  const banderas = p(29, 29) === 1;
  const d = conCero(p(4, 0), doble);
  const n = conCero(p(9, 5), doble);
  const m = conCero(p(20, 16), doble);
  const s = banderas ? 's' : '';
  const hace = resta
    ? `Resta ${m} a ${n}, y uno más si quedaba algo por restar (C = 0), y guarda el resultado en ${d}`
    : `Suma ${n}, ${m} y el acarreo, y guarda el resultado en ${d}`;
  return {
    texto: resta && p(9, 5) === 31 ? `ngc${s} ${d}, ${m}` : `${resta ? 'sbc' : 'adc'}${s} ${d}, ${n}, ${m}`,
    hace: anotando(banderas, hace),
    campos: [
      campoSf(palabra),
      codigo(palabra, 'opc', 30, 29, 'Elige entre sumar y restar, y si cambia las banderas.'),
      codigo(palabra, 'codigo', 28, 21),
      campoRm(palabra, m),
      codigo(palabra, 'ceros', 15, 10, 'Siempre cero.'),
      campoRn(palabra, n),
      campoRd(palabra, d),
    ],
  };
}

function comparacionCondicional(palabra: Palabra): Escrita | null {
  const { p, c } = palabra;
  if (p(29, 29) !== 1 || p(10, 10) !== 0 || p(4, 4) !== 0) return null;
  const doble = p(31, 31) === 1;
  const n = conCero(p(9, 5), doble);
  const inmediato = p(11, 11) === 1;
  const otro = inmediato ? String(p(20, 16)) : conCero(p(20, 16), doble);
  const condicion = de(SE_CUMPLE, p(15, 12));
  const nombre = p(30, 30) === 1 ? 'ccmp' : 'ccmn';
  return {
    texto: `${nombre} ${n}, ${inmediato ? '#' : ''}${otro}, #${p(3, 0)}, ${de(CONDICIONES, p(15, 12))}`,
    hace: `Si ${condicion}, compara ${n} con ${otro}. Si no, pone las banderas a ${p(3, 0).toString(2).padStart(4, '0')}`,
    campos: [
      campoSf(palabra),
      codigo(palabra, 'opc', 30, 29, `Elige ${nombre}.`),
      codigo(palabra, 'codigo', 28, 21),
      inmediato ? c('inmediato', 'Inmediato', 20, 16, `Vale ${otro}.`) : campoRm(palabra, otro),
      c('condicion', 'Condición', 15, 12, `Compara si ${condicion}.`),
      codigo(
        palabra,
        'codigo-2',
        11,
        10,
        inmediato ? 'Compara con un inmediato.' : 'Compara con un registro.',
      ),
      campoRn(palabra, n),
      codigo(palabra, 'cero', 4, 4, 'Siempre 0.'),
      c('nzcv', 'Banderas si no compara', 3, 0, 'Los valores que se ponen en N, Z, C y V.'),
    ],
  };
}

/** Elegir entre dos registros sin saltar. */
function eleccion(palabra: Palabra): Escrita | null {
  const { p, c } = palabra;
  if (p(29, 29) !== 0 || p(11, 11) !== 0) return null;
  const doble = p(31, 31) === 1;
  const cual = p(30, 30) * 2 + p(10, 10);
  const d = conCero(p(4, 0), doble);
  const n = conCero(p(9, 5), doble);
  const m = conCero(p(20, 16), doble);
  const cond = p(15, 12);
  const contraria = cond ^ 1;
  const siAlReves = de(SE_CUMPLE, contraria);
  const nombre = de(['csel', 'csinc', 'csinv', 'csneg'], cual);
  const campos = [
    campoSf(palabra),
    codigo(palabra, 'opc', 30, 29, 'Con el bit 10, elige entre csel, csinc, csinv y csneg.'),
    codigo(palabra, 'codigo', 28, 21),
    campoRm(palabra, m, 'Registro que copia si no se cumple'),
    c('condicion', 'Condición', 15, 12, `Se cumple si ${de(SE_CUMPLE, cond)}.`),
    codigo(palabra, 'op2', 11, 10, `Elige ${nombre}.`),
    campoRn(palabra, n, 'Registro que copia si se cumple'),
    campoRd(palabra, d),
  ];
  const cambiado = de([m, `${m} + 1`, `${m} con los bits al revés`, `${m} con el signo cambiado`], cual);
  if (cual === 0 || cond > 13 || n !== m) {
    return {
      texto: `${nombre} ${d}, ${n}, ${m}, ${de(CONDICIONES, cond)}`,
      hace: `Pone ${n} en ${d} si ${de(SE_CUMPLE, cond)}. Si no, pone ${cambiado}`,
      campos,
    };
  }
  if (p(9, 5) === 31 && cual < 3) {
    return {
      texto: `${cual === 1 ? 'cset' : 'csetm'} ${d}, ${de(CONDICIONES, contraria)}`,
      hace: `Pone ${cual === 1 ? 'un 1' : 'todo unos'} en ${d} si ${siAlReves}. Si no, pone un 0`,
      campos,
    };
  }
  return {
    texto: `${de(['', 'cinc', 'cinv', 'cneg'], cual)} ${d}, ${n}, ${de(CONDICIONES, contraria)}`,
    hace: `Pone en ${d} ${cambiado} si ${siAlReves}. Si no, copia ${n}`,
    campos,
  };
}

const DE_DOS: Readonly<Record<number, readonly [string, Cuenta]>> = {
  2: ['udiv', 'cociente'],
  3: ['sdiv', 'cociente'],
  8: ['lsl', 'izquierda'],
  9: ['lsr', 'derecha'],
  10: ['asr', 'derecha-signo'],
  11: ['ror', 'giro'],
};

const DE_UNO: Readonly<Record<string, (d: string, n: string) => string>> = {
  rbit: (d, n) => `Pone en ${d} los bits de ${n} en orden contrario`,
  rev16: (d, n) => `Pone en ${d} los bytes de ${n}, con cada pareja en orden contrario`,
  rev32: (d, n) => `Pone en ${d} los bytes de ${n}, con cada grupo de cuatro en orden contrario`,
  rev: (d, n) => `Pone en ${d} los bytes de ${n} en orden contrario`,
  clz: (d, n) => `Cuenta cuántos ceros hay al principio de ${n} y lo guarda en ${d}`,
  cls: (d, n) => `Cuenta cuántos bits iguales al de signo le siguen en ${n} y lo guarda en ${d}`,
};

function deUnoODos(palabra: Palabra): Escrita | null {
  const { p } = palabra;
  if (p(29, 29) !== 0) return null;
  const doble = p(31, 31) === 1;
  const d = conCero(p(4, 0), doble);
  const n = conCero(p(9, 5), doble);
  const m = conCero(p(20, 16), doble);
  const opcion = p(15, 10);
  const conCampos = (nombre: string, segundo: Campo): readonly Campo[] => [
    campoSf(palabra),
    codigo(palabra, 'codigo', 30, 21),
    segundo,
    codigo(palabra, 'opcode', 15, 10, `Elige ${nombre}.`),
    campoRn(palabra, n),
    campoRd(palabra, d),
  ];
  if (p(30, 30) === 0) {
    const hallada = DE_DOS[opcion];
    if (hallada === undefined) return null;
    const [nombre, que] = hallada;
    return {
      texto: `${nombre} ${d}, ${n}, ${m}`,
      hace: conMatices(nombre === 'udiv' ? ['sin signo'] : [], cuenta(que, d, n, m)),
      campos: conCampos(nombre, campoRm(palabra, m)),
    };
  }
  const nombre = de(['rbit', 'rev16', doble ? 'rev32' : 'rev', doble ? 'rev' : '', 'clz', 'cls'], opcion);
  const contar = DE_UNO[nombre];
  if (p(20, 16) !== 0 || contar === undefined) return null;
  return {
    texto: `${nombre} ${d}, ${n}`,
    hace: contar(d, n),
    campos: conCampos(nombre, codigo(palabra, 'ceros', 20, 16, 'No se usa.')),
  };
}

/** Multiplicar, y multiplicar y sumar de una vez. */
function deTres(palabra: Palabra): Escrita | null {
  const { p, c } = palabra;
  const doble = p(31, 31) === 1;
  const clase = p(23, 21);
  const resta = p(15, 15) === 1;
  const larga = clase === 1 || clase === 5;
  const alta = clase === 2 || clase === 6;
  if (p(30, 29) !== 0 || (clase !== 0 && !doble) || (clase !== 0 && !larga && !alta) || (alta && resta))
    return null;
  const d = conCero(p(4, 0), doble);
  const n = conCero(p(9, 5), doble && !larga);
  const m = conCero(p(20, 16), doble && !larga);
  const a = conCero(p(14, 10), doble);
  const sinSigno = clase > 3;
  const conLetra = clase === 0 ? '' : sinSigno ? 'u' : 's';
  const dos = alta || p(14, 10) === 31;
  const raiz = alta ? 'mulh' : de(dos ? ['mul', 'mneg'] : ['madd', 'msub'], resta ? 1 : 0);
  const producto = `Multiplica ${n} por ${m}`;
  const hace = ((): string => {
    if (alta) return `${producto} y guarda en ${d} los 64 bits altos del producto`;
    if (dos) return `${producto} y guarda el resultado en ${d}${resta ? ' con el signo cambiado' : ''}`;
    if (resta) return `${producto}, resta el resultado a ${a} y lo guarda en ${d}`;
    return `${producto}, suma ${a} y guarda el resultado en ${d}`;
  })();
  return {
    texto: `${conLetra}${raiz}${larga ? 'l' : ''} ${d}, ${n}, ${m}${dos ? '' : `, ${a}`}`,
    hace: conMatices(sinSigno ? ['sin signo'] : [], hace),
    campos: [
      campoSf(palabra),
      codigo(palabra, 'codigo', 30, 21),
      campoRm(palabra, m),
      codigo(palabra, 'o0', 15, 15, resta ? 'Un 1: el producto se resta.' : 'Un 0: el producto se suma.'),
      c('ra', 'Tercer registro que lee', 14, 10, alta ? 'No se usa.' : elNumero(p(14, 10), a)),
      campoRn(palabra, n),
      campoRd(palabra, d),
    ],
  };
}

export function cuentasConRegistros(palabra: Palabra): Escrita | null {
  const { p } = palabra;
  switch (p(28, 24)) {
    case 0b01010:
      return logica(palabra);
    case 0b01011:
      return suma(palabra);
    case 0b11011:
      return deTres(palabra);
    default:
  }
  switch (p(28, 21)) {
    case 0b11010000:
      return conAcarreo(palabra);
    case 0b11010010:
      return comparacionCondicional(palabra);
    case 0b11010100:
      return eleccion(palabra);
    case 0b11010110:
      return deUnoODos(palabra);
    default:
      return null;
  }
}
