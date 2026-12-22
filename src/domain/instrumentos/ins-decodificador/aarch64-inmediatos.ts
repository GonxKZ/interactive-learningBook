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
  conPila,
} from './aarch64-palabra.ts';
import type { Escrita, Palabra } from './aarch64-palabra.ts';
import { campo, conSigno, de, hexadecimal } from './bits.ts';
import { cuenta } from './frases.ts';
import type { Cuenta } from './frases.ts';

/** AArch64: las cuentas que llevan un número escrito dentro. */

function relativaAlPc(palabra: Palabra): Escrita {
  const { p, c, bytes, direccion } = palabra;
  const paginas = p(31, 31) === 1;
  const distancia = conSigno(p(23, 5) * 4 + p(30, 29), 21);
  const d = conCero(p(4, 0), true);
  const origen = paginas ? direccion - (direccion % 4096n) : direccion;
  const destino = hexadecimal(BigInt.asUintN(64, origen + BigInt(distancia) * (paginas ? 4096n : 1n)));
  return {
    texto: `${paginas ? 'adrp' : 'adr'} ${d}, ${destino}`,
    hace: `Pone en ${d} la dirección ${destino}${paginas ? ', donde empieza un bloque de 4096 bytes' : ''}`,
    campos: [
      c(
        'op',
        'Código de operación',
        31,
        31,
        paginas ? 'Un 1: cuenta en bloques de 4096 bytes.' : 'Un 0: cuenta en bytes.',
      ),
      codigo(palabra, 'codigo', 28, 24),
      campo(
        bytes,
        'inmediato',
        'Inmediato',
        [
          [23, 5],
          [30, 29],
        ],
        `Vale ${distancia}: a cuánta distancia está de esta instrucción.`,
      ),
      campoRd(palabra, d),
    ],
  };
}

function sumaConInmediato(palabra: Palabra): Escrita {
  const { p, c } = palabra;
  const doble = p(31, 31) === 1;
  const resta = p(30, 30) === 1;
  const banderas = p(29, 29) === 1;
  const alto = p(22, 22) === 1;
  const valor = p(21, 10);
  const total = alto ? valor * 4096 : valor;
  const n = conPila(p(9, 5), doble);
  const d = banderas ? conCero(p(4, 0), doble) : conPila(p(4, 0), doble);
  const inmediato = `#${valor}${alto ? ', lsl #12' : ''}`;
  const campos = [
    campoSf(palabra),
    c('op', 'Código de operación', 30, 30, resta ? 'Un 1: resta.' : 'Un 0: suma.'),
    campoS(palabra),
    codigo(palabra, 'codigo', 28, 23),
    c(
      'sh',
      'Desplazamiento del inmediato',
      22,
      22,
      alto ? 'Un 1: el inmediato se multiplica por 4096.' : 'Un 0: el inmediato se usa tal cual.',
    ),
    c('inmediato', 'Inmediato', 21, 10, `Vale ${valor}.`),
    campoRn(palabra, n),
    campoRd(palabra, d),
  ];
  if (banderas && p(4, 0) === 31) {
    return {
      texto: `${resta ? 'cmp' : 'cmn'} ${n}, ${inmediato}`,
      hace: compara(resta, n, String(total)),
      campos,
    };
  }
  if (!resta && !banderas && valor === 0 && !alto && (p(4, 0) === 31 || p(9, 5) === 31)) {
    return { texto: `mov ${d}, ${n}`, hace: `Copia ${n} en ${d}`, campos };
  }
  return {
    texto: `${resta ? 'sub' : 'add'}${banderas ? 's' : ''} ${d}, ${n}, ${inmediato}`,
    hace: anotando(banderas, cuenta(resta ? 'resta' : 'suma', d, n, String(total))),
    campos,
  };
}

/** Los inmediatos lógicos son un grupo de unos que se repite: aquí se reconstruye. `null` si no vale. */
function patronDeBits(n: number, giro: number, unos: number, ancho: 32 | 64): bigint | null {
  const largo = 31 - Math.clz32(n * 64 + (63 - unos));
  const tamano = 2 ** largo;
  if (largo < 1 || tamano > ancho) return null;
  const seguidos = (unos % tamano) + 1;
  if (seguidos === tamano) return null;
  const vueltas = giro % tamano;
  const base = (1n << BigInt(seguidos)) - 1n;
  const girado = BigInt.asUintN(tamano, (base >> BigInt(vueltas)) | (base << BigInt(tamano - vueltas)));
  return Array.from({ length: ancho / tamano }, (_, lugar) => girado << BigInt(lugar * tamano)).reduce(
    (todo, grupo) => todo | grupo,
    0n,
  );
}

const LOGICAS = ['and', 'orr', 'eor', 'ands'];
const CUENTAS_LOGICAS: readonly Cuenta[] = ['y', 'o', 'o-exclusiva', 'y'];

/** ¿Se puede poner ese número con una sola `movz` o `movn`? Entonces LLVM no lo escribe como `mov`. */
function cabeEnUnMovimiento(valor: bigint, ancho: 32 | 64): boolean {
  const enUnaMitad = (cual: bigint): boolean =>
    [0n, 16n, 32n, 48n].some((lugar) => (cual & ~(0xffffn << lugar)) === 0n);
  return enUnaMitad(valor) || enUnaMitad(BigInt.asUintN(ancho, ~valor));
}

function logicaConInmediato(palabra: Palabra): Escrita | null {
  const { p, c } = palabra;
  const doble = p(31, 31) === 1;
  const ancho = doble ? 64 : 32;
  if (!doble && p(22, 22) === 1) return null;
  const valor = patronDeBits(p(22, 22), p(21, 16), p(15, 10), ancho);
  if (valor === null) return null;
  const opcion = p(30, 29);
  const n = conCero(p(9, 5), doble);
  const d = opcion === 3 ? conCero(p(4, 0), doble) : conPila(p(4, 0), doble);
  const patron = `Entre los tres (N, giro y unos) describen ${hexadecimal(valor)}, un grupo de unos que se repite.`;
  const campos = [
    campoSf(palabra),
    codigo(palabra, 'opc', 30, 29, `Elige ${de(LOGICAS, opcion)}.`),
    codigo(palabra, 'codigo', 28, 23),
    c('n', 'Inmediato: tamaño del grupo', 22, 22, patron),
    c('immr', 'Inmediato: giro', 21, 16, patron),
    c('imms', 'Inmediato: cuántos unos', 15, 10, patron),
    campoRn(palabra, n),
    campoRd(palabra, d),
  ];
  if (opcion === 3 && p(4, 0) === 31) {
    return {
      texto: `tst ${n}, #${hexadecimal(valor)}`,
      hace: `Hace la Y lógica de ${n} y ${hexadecimal(valor)}, y solo anota en las banderas cómo ha salido`,
      campos,
    };
  }
  if (opcion === 1 && p(9, 5) === 31 && !cabeEnUnMovimiento(valor, ancho)) {
    return {
      texto: `mov ${d}, #${BigInt.asIntN(ancho, valor)}`,
      hace: `Pone ${hexadecimal(valor)} en ${d}`,
      campos,
    };
  }
  return {
    texto: `${de(LOGICAS, opcion)} ${d}, ${n}, #${hexadecimal(valor)}`,
    hace: anotando(opcion === 3, cuenta(CUENTAS_LOGICAS[opcion] ?? 'y', d, n, hexadecimal(valor))),
    campos,
  };
}

function movimientoAncho(palabra: Palabra): Escrita | null {
  const { p, c } = palabra;
  const doble = p(31, 31) === 1;
  const opcion = p(30, 29);
  const lugar = p(22, 21) * 16;
  if (opcion === 1 || (!doble && lugar > 16)) return null;
  const valor = p(20, 5);
  const d = conCero(p(4, 0), doble);
  const nombre = de(['movn', '', 'movz', 'movk'], opcion);
  const campos = [
    campoSf(palabra),
    codigo(palabra, 'opc', 30, 29, `Elige ${nombre}.`),
    codigo(palabra, 'codigo', 28, 23),
    c('hw', 'Dónde va el inmediato', 22, 21, `Empieza en el bit ${lugar} del registro.`),
    c('inmediato', 'Inmediato', 20, 5, `Vale ${valor}.`),
    campoRd(palabra, d),
  ];
  const donde = lugar === 0 ? '' : `, lsl #${lugar}`;
  if (opcion === 3) {
    return {
      texto: `movk ${d}, #${valor}${donde}`,
      hace: `Pone ${valor} en los bits ${lugar} a ${lugar + 15} de ${d} y deja los demás como estaban`,
      campos,
    };
  }
  const puesto = BigInt(valor) << BigInt(lugar);
  const entero = BigInt.asIntN(doble ? 64 : 32, opcion === 0 ? ~puesto : puesto);
  const seEscribeMov = !(valor === 0 && lugar !== 0) && !(opcion === 0 && !doble && valor === 0xffff);
  return {
    texto: seEscribeMov ? `mov ${d}, #${entero}` : `${nombre} ${d}, #${valor}${donde}`,
    hace: `Pone ${String(entero).replace('-', '−')} en ${d}`,
    campos,
  };
}

interface Recorte {
  readonly signo: boolean;
  readonly doble: boolean;
  readonly r: number;
  readonly s: number;
  readonly d: string;
  readonly n: string;
  /** El registro de origen, con su nombre de 32 bits. */
  readonly corto: string;
}

const bitsSeguidos = (cuantos: number): string => (cuantos === 1 ? '1 bit' : `${cuantos} bits`);

/** `sbfm` y `ubfm` tienen media docena de nombres, según qué bits cojan. */
function recortar({ signo, doble, r, s, d, n, corto }: Recorte): Omit<Escrita, 'campos'> {
  const ultimo = doble ? 63 : 31;
  const desde = (ultimo + 1 - r) % (ultimo + 1);
  if (s === ultimo) {
    return {
      texto: `${signo ? 'asr' : 'lsr'} ${d}, ${n}, #${r}`,
      hace: cuenta(signo ? 'derecha-signo' : 'derecha', d, n, String(r)),
    };
  }
  if (!signo && s + 1 === r)
    return { texto: `lsl ${d}, ${n}, #${desde}`, hace: cuenta('izquierda', d, n, String(desde)) };
  const extension = r === 0 ? { 7: 'b', 15: 'h', 31: 'w' }[s] : undefined;
  if (extension !== undefined && (signo || !doble)) {
    return {
      texto: `${signo ? 'sxt' : 'uxt'}${extension} ${d}, ${corto}`,
      hace: `Copia en ${d} los ${s + 1} bits bajos de ${corto} y ${signo ? 'repite el signo en los demás' : 'rellena con ceros'}`,
    };
  }
  const letra = signo ? 's' : 'u';
  const relleno = signo ? 'repite el signo en los de arriba' : 'rellena con ceros';
  if (s < r) {
    return {
      texto: `${letra}bfiz ${d}, ${n}, #${desde}, #${s + 1}`,
      hace: `Coge ${bitsSeguidos(s + 1)} de abajo de ${n}, los pone en ${d} a partir del bit ${desde} y ${relleno}`,
    };
  }
  return {
    texto: `${letra}bfx ${d}, ${n}, #${r}, #${s - r + 1}`,
    hace: `Coge ${bitsSeguidos(s - r + 1)} de ${n} a partir del bit ${r}, los pone abajo en ${d} y ${relleno}`,
  };
}

function campoDeBits(palabra: Palabra): Escrita | null {
  const { p, c } = palabra;
  const doble = p(31, 31) === 1;
  const ancho = doble ? 64 : 32;
  const opcion = p(30, 29);
  const r = p(21, 16);
  const s = p(15, 10);
  if (opcion === 3 || p(22, 22) !== p(31, 31) || r >= ancho || s >= ancho) return null;
  const d = conCero(p(4, 0), doble);
  const n = conCero(p(9, 5), doble);
  const campos = [
    campoSf(palabra),
    codigo(palabra, 'opc', 30, 29, 'Elige qué se hace con los bits que no se cogen.'),
    codigo(palabra, 'codigo', 28, 23),
    codigo(palabra, 'n', 22, 22, 'Repite el tamaño.'),
    c('immr', 'Giro', 21, 16, `Vale ${r}: cuántos bits se gira a la derecha.`),
    c('imms', 'Último bit', 15, 10, `Vale ${s}: el último bit que se coge.`),
    campoRn(palabra, n),
    campoRd(palabra, d),
  ];
  if (opcion !== 1) {
    return {
      ...recortar({ signo: opcion === 0, doble, r, s, d, n, corto: conCero(p(9, 5), false) }),
      campos,
    };
  }
  if (s < r) {
    const desde = ancho - r;
    return {
      texto: `bfi ${d}, ${n}, #${desde}, #${s + 1}`,
      hace: `Coge ${bitsSeguidos(s + 1)} de abajo de ${n}, los pone en ${d} a partir del bit ${desde} y deja los demás como estaban`,
      campos,
    };
  }
  return {
    texto: `bfxil ${d}, ${n}, #${r}, #${s - r + 1}`,
    hace: `Coge ${bitsSeguidos(s - r + 1)} de ${n} a partir del bit ${r}, los pone abajo en ${d} y deja los demás como estaban`,
    campos,
  };
}

function extraer(palabra: Palabra): Escrita | null {
  const { p, c } = palabra;
  const doble = p(31, 31) === 1;
  if (p(30, 29) !== 0 || p(21, 21) !== 0 || p(22, 22) !== p(31, 31) || (!doble && p(15, 15) === 1))
    return null;
  const d = conCero(p(4, 0), doble);
  const n = conCero(p(9, 5), doble);
  const m = conCero(p(20, 16), doble);
  const bajo = p(15, 10);
  const escrita =
    n === m
      ? { texto: `ror ${d}, ${n}, #${bajo}`, hace: cuenta('giro', d, n, String(bajo)) }
      : {
          texto: `extr ${d}, ${n}, ${m}, #${bajo}`,
          hace: `Pone ${m} detrás de ${n} y guarda en ${d} los ${doble ? 64 : 32} bits que hay a partir del bit ${bajo}`,
        };
  return {
    ...escrita,
    campos: [
      campoSf(palabra),
      codigo(palabra, 'codigo', 30, 21),
      campoRm(palabra, m),
      c('imms', 'Desde qué bit', 15, 10, `Vale ${bajo}.`),
      campoRn(palabra, n),
      campoRd(palabra, d),
    ],
  };
}

export function cuentasConInmediato(palabra: Palabra): Escrita | null {
  switch (palabra.p(25, 23)) {
    case 0:
    case 1:
      return relativaAlPc(palabra);
    case 2:
      return sumaConInmediato(palabra);
    case 4:
      return logicaConInmediato(palabra);
    case 5:
      return movimientoAncho(palabra);
    case 6:
      return campoDeBits(palabra);
    case 7:
      return extraer(palabra);
    default:
      return null;
  }
}
