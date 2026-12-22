import { campoRd, campoRm, campoRn, codigo, conCero, conPila, elNumero } from './aarch64-palabra.ts';
import type { Escrita, Palabra } from './aarch64-palabra.ts';
import { conSigno, de, direccionEn, hexadecimal } from './bits.ts';
import { conMayuscula, conMinuscula, enFrase, enMemoria, mas, sumarNumero } from './frases.ts';

/** AArch64: cargar de la memoria y escribir en ella. Sin las vectoriales. */

const CEROS = ' y rellena con ceros';
const SIGNO = ' y extiende el signo';

interface Acceso {
  readonly nombre: string;
  readonly carga: boolean;
  readonly bytes: number;
  readonly doble: boolean;
  /** Qué se hace con los bits que faltan hasta llenar el registro. */
  readonly relleno: string;
}

function accesoDe(tamano: number, opcion: number): Acceso | null {
  const bytes = 2 ** tamano;
  const doble = tamano === 3;
  const letra = de(['b', 'h', '', ''], tamano);
  if (opcion === 0) return { nombre: `str${letra}`, carga: false, bytes, doble, relleno: '' };
  if (opcion === 1) return { nombre: `ldr${letra}`, carga: true, bytes, doble, relleno: doble ? '' : CEROS };
  if (doble || (tamano === 2 && opcion === 3)) return null;
  return {
    nombre: `ldrs${de(['b', 'h', 'w'], tamano)}`,
    carga: true,
    bytes,
    doble: opcion === 2,
    relleno: SIGNO,
  };
}

function mueve({ carga, relleno, bytes, doble }: Acceso, t: string, donde: string): string {
  if (carga) return `Carga en ${t} ${enMemoria(bytes, donde)}${relleno}`;
  return `Escribe ${bytes < (doble ? 8 : 4) ? `la parte baja de ${t}` : t} en ${enMemoria(bytes, donde)}`;
}

type Modo = 'fija' | 'despues' | 'antes';
const CUANDO: Readonly<Record<Modo, string>> = {
  fija: 'No cambia.',
  despues: 'Después de usarlo.',
  antes: 'Antes de usarlo.',
};

function direccionEscrita(modo: Modo, n: string, distancia: number): string {
  if (modo === 'despues') return `[${n}], #${distancia}`;
  if (modo === 'antes') return `[${n}, #${distancia}]!`;
  return distancia === 0 ? `[${n}]` : `[${n}, #${distancia}]`;
}

/** Mueve el dato y, si toca, también el puntero, en el orden en que ocurre. */
function conPuntero(modo: Modo, trae: string, n: string, distancia: number): string {
  if (modo === 'fija') return trae;
  const puntero = sumarNumero(distancia, n);
  return modo === 'despues'
    ? `${trae} y después ${puntero}`
    : `${conMayuscula(puntero)} y después ${conMinuscula(trae)}`;
}

function porParejas(palabra: Palabra): Escrita | null {
  const { p, c } = palabra;
  const opcion = p(31, 30);
  const modo = ([undefined, 'despues', 'fija', 'antes'] as const)[p(24, 23)];
  const carga = p(22, 22) === 1;
  if (opcion === 3 || modo === undefined || (opcion === 1 && !carga)) return null;
  const doble = opcion !== 0;
  const bytes = opcion === 2 ? 8 : 4;
  const distancia = conSigno(p(21, 15), 7) * bytes;
  const t = conCero(p(4, 0), doble);
  const u = conCero(p(14, 10), doble);
  const n = conPila(p(9, 5), true);
  const nombre = opcion === 1 ? 'ldpsw' : `${carga ? 'ld' : 'st'}p`;
  const donde = modo === 'fija' ? mas(n, distancia) : n;
  const trae = `${carga ? 'Carga' : 'Escribe'} ${t} y ${u}, uno detrás de otro, a partir de la dirección ${donde}${opcion === 1 ? SIGNO : ''}`;
  return {
    texto: `${nombre} ${t}, ${u}, ${direccionEscrita(modo, n, distancia)}`,
    hace: conPuntero(modo, trae, n, distancia),
    campos: [
      c('tamano', 'Tamaño', 31, 30, `Cada uno ocupa ${bytes} bytes en la memoria.`),
      codigo(palabra, 'codigo', 29, 25),
      c('modo', 'Cuándo cambia el puntero', 24, 23, CUANDO[modo]),
      c(
        'l',
        '¿Carga o escribe?',
        22,
        22,
        carga ? 'Un 1: carga de la memoria.' : 'Un 0: escribe en la memoria.',
      ),
      c(
        'inmediato',
        'Inmediato',
        21,
        15,
        `Vale ${enFrase(distancia / bytes)}, y se multiplica por ${bytes}.`,
      ),
      c('rt2', 'Segundo registro', 14, 10, elNumero(p(14, 10), u)),
      campoRn(palabra, n, 'Registro con la dirección'),
      campoRd(palabra, t, 'Primer registro'),
    ],
  };
}

/** El segundo registro que da la distancia, y cómo se alarga hasta 64 bits. */
function conIndice(palabra: Palabra, acceso: Acceso, t: string, n: string): Omit<Escrita, 'campos'> | null {
  const { p } = palabra;
  const extension = { 2: 'uxtw', 3: 'lsl', 6: 'sxtw', 7: 'sxtx' }[p(15, 13)];
  if (p(11, 10) !== 2 || extension === undefined) return null;
  const m = conCero(p(20, 16), p(13, 13) === 1);
  const escalado = p(12, 12) === 1;
  const cola = extension === 'lsl' && !escalado ? '' : `, ${extension}${escalado ? ` #${p(31, 30)}` : ''}`;
  const veces = escalado && p(31, 30) > 0 ? `${acceso.bytes}·` : '';
  return {
    texto: `${acceso.nombre} ${t}, [${n}, ${m}${cola}]`,
    hace: mueve(acceso, t, `${n} + ${veces}${m}`),
  };
}

function unoSolo(palabra: Palabra): Escrita | null {
  const { p, c } = palabra;
  const acceso = accesoDe(p(31, 30), p(23, 22));
  if (acceso === null) return null;
  const { nombre, bytes, carga } = acceso;
  const t = conCero(p(4, 0), acceso.doble);
  const n = conPila(p(9, 5), true);
  const principio = [
    c('tamano', 'Tamaño', 31, 30, `Mueve ${bytes === 1 ? '1 byte' : `${bytes} bytes`}.`),
    codigo(palabra, 'codigo', 29, 24),
    c('opc', '¿Carga o escribe?', 23, 22, `Elige ${nombre}.`),
  ];
  const final = [
    campoRn(palabra, n, 'Registro con la dirección'),
    campoRd(palabra, t, carga ? 'Registro de destino' : 'Registro que escribe'),
  ];

  if (p(24, 24) === 1) {
    const distancia = p(21, 10) * bytes;
    const inmediato = c('inmediato', 'Inmediato', 21, 10, `Vale ${p(21, 10)}, y se multiplica por ${bytes}.`);
    return {
      texto: `${nombre} ${t}, ${direccionEscrita('fija', n, distancia)}`,
      hace: mueve(acceso, t, mas(n, distancia)),
      campos: [...principio, inmediato, ...final],
    };
  }
  if (p(21, 21) === 1) {
    const escrita = conIndice(palabra, acceso, t, n);
    if (escrita === null) return null;
    return {
      ...escrita,
      campos: [
        ...principio,
        codigo(palabra, 'codigo-2', 21, 21, 'Un 1: la distancia está en un registro.'),
        campoRm(palabra, conCero(p(20, 16), p(13, 13) === 1), 'Registro con el índice'),
        c(
          'extension',
          'Cómo se alarga el índice',
          15,
          13,
          p(13, 13) === 1 ? 'Ya tiene 64 bits.' : 'De 32 bits a 64.',
        ),
        c(
          's',
          '¿Se multiplica el índice?',
          12,
          12,
          p(12, 12) === 1 ? `Un 1: por ${bytes}, el tamaño del dato.` : 'Un 0: no.',
        ),
        codigo(palabra, 'codigo-3', 11, 10, 'Completa el código de operación.'),
        ...final,
      ],
    };
  }
  const modo = (['fija', 'despues', undefined, 'antes'] as const)[p(11, 10)];
  if (modo === undefined) return null;
  const distancia = conSigno(p(20, 12), 9);
  const suNombre = modo === 'fija' ? nombre.replace(/^(ld|st)r/u, '$1ur') : nombre;
  return {
    texto: `${suNombre} ${t}, ${direccionEscrita(modo, n, distancia)}`,
    hace: conPuntero(modo, mueve(acceso, t, modo === 'fija' ? mas(n, distancia) : n), n, distancia),
    campos: [
      ...principio,
      codigo(palabra, 'codigo-2', 21, 21, 'Un 0: la distancia es un inmediato.'),
      c('inmediato', 'Inmediato', 20, 12, `Vale ${enFrase(distancia)}, en bytes.`),
      c('modo', 'Cuándo cambia el puntero', 11, 10, CUANDO[modo]),
      ...final,
    ],
  };
}

function exclusiva(palabra: Palabra): Escrita | null {
  const { p, c } = palabra;
  const tamano = p(31, 30);
  const ordenada = p(23, 23) === 1;
  const carga = p(22, 22) === 1;
  const suave = p(15, 15) === 0;
  const responde = !carga && !ordenada;
  if (p(21, 21) === 1 || p(14, 10) !== 31 || (ordenada && suave) || (!responde && p(20, 16) !== 31))
    return null;
  const t = conCero(p(4, 0), tamano === 3);
  const s = conCero(p(20, 16), false);
  const n = conPila(p(9, 5), true);
  const donde = enMemoria(2 ** tamano, n);
  const orden = suave ? 'x' : carga ? 'ax' : 'lx';
  const nombre = `${carga ? 'ld' : 'st'}${ordenada ? (carga ? 'a' : 'l') : orden}r${de(['b', 'h', '', ''], tamano)}`;
  const frases = {
    ldar: `Carga en ${t} ${donde}, antes que cualquier acceso posterior`,
    stlr: `Escribe ${t} en ${donde}, después de todos los accesos anteriores`,
    ld: `Carga en ${t} ${donde} y se queda pendiente de si alguien los cambia`,
    st: `Escribe ${t} en ${donde} si nadie los ha cambiado, y pone en ${s} un 0 si ha podido`,
  };
  const ordenadas = carga ? frases.ldar : frases.stlr;
  const vigiladas = carga ? frases.ld : frases.st;
  return {
    texto: `${nombre} ${responde ? `${s}, ` : ''}${t}, [${n}]`,
    hace: ordenada ? ordenadas : vigiladas,
    campos: [
      c('tamano', 'Tamaño', 31, 30, `Mueve ${tamano === 0 ? '1 byte' : `${2 ** tamano} bytes`}.`),
      codigo(palabra, 'codigo', 29, 21),
      c('rs', 'Registro con la respuesta', 20, 16, responde ? elNumero(p(20, 16), s) : 'No se usa.'),
      c(
        'o0',
        'Orden de memoria',
        15,
        15,
        suave ? 'Un 0: no ordena los demás accesos.' : 'Un 1: ordena los demás accesos.',
      ),
      codigo(palabra, 'fijo', 14, 10, 'No se usa.'),
      campoRn(palabra, n, 'Registro con la dirección'),
      campoRd(palabra, t, carga ? 'Registro de destino' : 'Registro que escribe'),
    ],
  };
}

function cercaDelPrograma(palabra: Palabra): Escrita | null {
  const { p, c, direccion } = palabra;
  const opcion = p(31, 30);
  if (opcion === 3) return null;
  const t = conCero(p(4, 0), opcion !== 0);
  const distancia = conSigno(p(23, 5), 19);
  const destino = hexadecimal(direccionEn(direccion, distancia * 4));
  return {
    texto: `${opcion === 2 ? 'ldrsw' : 'ldr'} ${t}, ${destino}`,
    hace: `Carga en ${t} ${enMemoria(opcion === 1 ? 8 : 4, destino)}${de([CEROS, '', SIGNO], opcion)}`,
    campos: [
      codigo(palabra, 'opc', 31, 30, 'Elige cuántos bytes carga.'),
      codigo(palabra, 'codigo', 29, 24),
      c(
        'inmediato',
        'Inmediato',
        23,
        5,
        `Vale ${enFrase(distancia)}: a cuántos grupos de cuatro bytes de aquí está el dato.`,
      ),
      campoRd(palabra, t),
    ],
  };
}

export function memoria(palabra: Palabra): Escrita | null {
  const { p } = palabra;
  if (p(26, 26) === 1) return null; // Las vectoriales.
  if (p(29, 24) === 0b001000) return exclusiva(palabra);
  if (p(29, 24) === 0b011000) return cercaDelPrograma(palabra);
  if (p(25, 25) === 1) return null;
  if (p(29, 27) === 0b111) return unoSolo(palabra);
  return p(29, 27) === 0b101 ? porParejas(palabra) : null;
}
