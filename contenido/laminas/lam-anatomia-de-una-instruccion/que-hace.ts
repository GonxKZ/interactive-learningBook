/**
 * Lo que hace cada instrucción con los registros y con la memoria.
 *
 * La de x86-64 la ejecuta la máquina del simulador que va paso a paso, y aquí solo se mira qué ha cambiado. Las de
 * AArch64 y RISC-V que salen en la lámina no hacen más que llevar un dato de la memoria a un registro o al revés, y se
 * hace lo que dicen sus campos.
 */
import { conSigno } from '#dominio/instrumentos/ins-decodificador/bits.ts';
import { decodificar } from '#dominio/instrumentos/ins-decodificador/decodificar.ts';
import { registro as deRiscv } from '#dominio/instrumentos/ins-decodificador/riscv-escribir.ts';
import type { Isa, Leida } from '#dominio/instrumentos/ins-decodificador/tipos.ts';
import { leerX86 } from '#dominio/instrumentos/ins-decodificador/x86-leer.ts';
import { registro64 } from '#dominio/instrumentos/ins-decodificador/x86-nombres.ts';
import type { EnMemoria, Operando } from '#dominio/instrumentos/ins-decodificador/x86-tipos.ts';
import { ejecutar, encender } from '#dominio/instrumentos/ins-paso-a-paso/maquina.ts';
import type { Zona } from '#dominio/instrumentos/ins-paso-a-paso/maquina.ts';
import { deHex } from '#dominio/instrumentos/ins-paso-a-paso/numeros.ts';

/** Dónde empieza la lista. Es un número redondo para que las cuentas se puedan rehacer con lápiz. */
export const LISTA = 1000;
export const POR_ELEMENTO = 8;

export interface Registro {
  readonly nombre: string;
  readonly vale: bigint;
}
export interface Situacion {
  /** Tres sitios: el que guarda la dirección, el que guarda la `i` y el del dato. Donde no hace falta ninguno, `null`. */
  readonly registros: readonly (Registro | null)[];
  /** Los números de la lista, de ocho bytes cada uno. */
  readonly lista: readonly bigint[];
}

export interface Hecho {
  /** Cómo queda todo. Si no se puede hacer, igual que estaba. */
  readonly despues: Situacion;
  /** Los números que se suman para dar la dirección, ya escritos, y lo que sale. */
  readonly direccion: { readonly sumandos: readonly string[]; readonly da: bigint } | null;
  /** Los bytes de la memoria que se leen o se escriben. */
  readonly acceso: { readonly desde: number; readonly cuantos: number; readonly escribe: boolean } | null;
  /** El número que va de un sitio a otro. `null` si no va ninguno o si no se sabe cuál es. */
  readonly dato: bigint | null;
  /** De dónde sale lo que guarda ahora cada cosa que ha cambiado: «12 + 9». */
  readonly cuentas: Readonly<Record<string, string>>;
  /** Por qué no se puede hacer, si no se puede. */
  readonly noSePuede: string | null;
}

/** Con el signo menos de verdad y las cifras de tres en tres. */
export const escrito = (valor: bigint | number): string => {
  const cifras = String(valor < 0 ? -valor : valor);
  return `${valor < 0 ? '−' : ''}${cifras.length > 4 ? cifras.replaceAll(/\B(?=(?:\d{3})+$)/gu, '\u202F') : cifras}`;
};
/** «+ 8» o «− 8», para seguir una cuenta. */
const sumando = (valor: bigint): string => (valor < 0n ? `− ${escrito(-valor)}` : `+ ${escrito(valor)}`);
export const elementoEn = (cual: number): string => `v[${cual}]`;

const bytesDe = (valor: bigint, cuantos: number): readonly number[] =>
  Array.from({ length: cuantos }, (_, lugar) => Number((valor >> BigInt(8 * lugar)) & 0xffn));
const numeroDe = (bytes: readonly number[]): bigint =>
  bytes.reduce((suma, byte, lugar) => suma + (BigInt(byte) << BigInt(8 * lugar)), 0n);
export const bytesDeLaLista = (lista: readonly bigint[]): readonly number[] =>
  lista.flatMap((valor) => bytesDe(valor, POR_ELEMENTO));
const listaDe = (bytes: readonly number[]): readonly bigint[] =>
  Array.from({ length: bytes.length / POR_ELEMENTO }, (_, cual) =>
    numeroDe(bytes.slice(cual * POR_ELEMENTO, (cual + 1) * POR_ELEMENTO)),
  );

const valorDe = ({ registros }: Situacion, nombre: string): bigint => {
  const suyo = registros.find((uno) => uno?.nombre === nombre);
  if (suyo === undefined || suyo === null) throw new Error(`No se sabe lo que hay en ${nombre}`);
  return suyo.vale;
};
const conRegistro = (situacion: Situacion, nombre: string, vale: bigint): Situacion => ({
  ...situacion,
  registros: situacion.registros.map((uno) =>
    uno?.nombre === nombre ? { nombre, vale: BigInt.asUintN(64, vale) } : uno,
  ),
});

/** Lo que dice el decodificador, que tiene que ser una instrucción entera. */
export function leida(isa: Isa, bytes: readonly number[]): Leida {
  const lectura = decodificar(isa, bytes, 0n);
  if (lectura.tipo !== 'instruccion') throw new Error(`${isa}: ${lectura.motivo}`);
  return lectura;
}

/* ---- x86-64 ---- */

const CODIGO = 4096;
/** Lo que viene justo detrás de la lista también es memoria del programa. */
function detrasDe(lista: readonly bigint[], direccion: bigint): boolean {
  const acaba = BigInt(LISTA + lista.length * POR_ELEMENTO);
  return direccion >= acaba && direccion < acaba + BigInt(POR_ELEMENTO);
}
const SIGNO: Readonly<Record<string, string>> = { add: '+', sub: '−' };

function direccionDeX86(
  { base, indice, escala, desplazamiento }: EnMemoria,
  antes: Situacion,
): NonNullable<Hecho['direccion']> {
  const partida = base === null ? 0n : valorDe(antes, registro64(base));
  const suIndice = indice === null ? 0n : valorDe(antes, registro64(indice));
  return {
    sumandos: [
      ...(base === null ? [] : [escrito(partida)]),
      ...(indice === null ? [] : [`+ ${escrito(suIndice)} × ${escala}`]),
      ...(desplazamiento === 0 ? [] : [sumando(BigInt(desplazamiento))]),
    ],
    da: BigInt.asUintN(64, partida + suIndice * BigInt(escala) + BigInt(desplazamiento)),
  };
}

function haceX86(bytes: readonly number[], antes: Situacion): Hecho {
  const { instruccion } = leerX86(bytes, BigInt(CODIGO));
  if (instruccion === null) throw new Error('No es una instrucción que sepa leer el decodificador');
  const { operacion, operandos } = instruccion;
  const [destino, fuente] = operandos;
  const enMemoria = operandos.find((uno): uno is EnMemoria => uno.tipo === 'memoria');
  const direccion = enMemoria === undefined ? null : direccionDeX86(enMemoria, antes);
  const escribe = destino?.tipo === 'memoria';
  // Se lee en ese sitio, y lo que haya en él no está en la lámina: ni se enseña un número ni se suma.
  if (
    enMemoria !== undefined &&
    direccion !== null &&
    operacion !== 'lea' &&
    detrasDe(antes.lista, direccion.da)
  )
    return {
      despues: antes,
      direccion,
      acceso: { desde: Number(direccion.da), cuantos: enMemoria.ancho, escribe },
      dato: null,
      cuentas: {},
      noSePuede: null,
    };

  const memoria: readonly Zona[] = [
    { id: 'codigo', nombre: 'Código', base: CODIGO, bytes, escribir: false, ejecutar: true },
    {
      id: 'lista',
      nombre: 'La lista',
      base: LISTA,
      bytes: bytesDeLaLista(antes.lista),
      escribir: true,
      ejecutar: false,
    },
  ];
  const conValor = antes.registros.flatMap((uno) => (uno === null ? [] : [[uno.nombre, uno.vale] as const]));
  const { cambios, maquina } = ejecutar(encender(memoria, CODIGO, new Map(conValor)));

  const { final } = maquina;
  const leidos =
    direccion === null || enMemoria === undefined || operacion === 'lea' || final !== null
      ? null
      : { desde: Number(direccion.da), cuantos: enMemoria.ancho };
  const loQueHay = (operando: Operando | undefined): bigint => {
    switch (operando?.tipo) {
      case 'registro':
        return BigInt.asUintN(8 * operando.ancho, valorDe(antes, registro64(operando.numero)));
      case 'inmediato':
        return operando.valor;
      case 'memoria': {
        if (operacion === 'lea') return direccion?.da ?? 0n;
        const desde = (leidos?.desde ?? LISTA) - LISTA;
        return numeroDe(bytesDeLaLista(antes.lista).slice(desde, desde + operando.ancho));
      }
      case 'destino':
      case undefined:
        return 0n;
    }
  };

  const signo = SIGNO[operacion];
  const dato = final === null && fuente !== undefined ? loQueHay(fuente) : null;
  const cuenta =
    dato === null || signo === undefined
      ? ''
      : `${escrito(loQueHay(destino))} ${signo === '+' ? sumando(dato) : sumando(-dato)}`;
  let despues = antes;
  const cuentas: Record<string, string> = {};
  for (const cambio of cambios) {
    if (cambio.tipo === 'registro') {
      const nombre = registro64(cambio.numero);
      despues = conRegistro(despues, nombre, deHex(cambio.ahora));
      cuentas[nombre] = cuenta;
    }
    if (cambio.tipo === 'memoria') {
      const lugar = Number(deHex(cambio.direccion)) - LISTA;
      const lista = bytesDeLaLista(despues.lista).toSpliced(lugar, cambio.ahora.length, ...cambio.ahora);
      despues = { ...despues, lista: listaDe(lista) };
      cuentas[elementoEn(Math.floor(lugar / POR_ELEMENTO))] = cuenta;
    }
  }
  return {
    despues,
    direccion,
    acceso: leidos === null ? null : { ...leidos, escribe },
    dato,
    cuentas,
    noSePuede: final === null ? null : 'motivo' in final ? final.motivo : final.tipo,
  };
}

/* ---- Las que solo llevan un dato de un sitio a otro ---- */

interface Traslado {
  readonly escribe: boolean;
  readonly cuantos: number;
  /** Si lo que llega es más corto que el registro, si se rellena con el signo. */
  readonly conSigno: boolean;
  readonly puntero: string;
  readonly dato: string;
  readonly suma: number;
  /** Cuándo se mueve el puntero, si se mueve. */
  readonly mueve: 'antes' | 'despues' | 'nunca';
}

const enBits = ({ campos }: Leida, id: string): string => campos.find((uno) => uno.id === id)?.bits ?? '';
const enNumero = (leido: Leida, id: string): number => Number.parseInt(enBits(leido, id), 2);

const MUEVE: Readonly<Record<string, Traslado['mueve']>> = { '00': 'nunca', '01': 'despues', '11': 'antes' };

function deAarch64(leido: Leida): Traslado {
  const opc = enBits(leido, 'opc');
  const mueve = MUEVE[enBits(leido, 'modo')];
  if (enBits(leido, 'codigo') !== '111000' || (opc !== '00' && opc !== '01') || mueve === undefined)
    throw new Error(`Esta lámina no cuenta «${leido.texto}»`);
  return {
    escribe: opc === '00',
    cuantos: 2 ** enNumero(leido, 'tamano'),
    conSigno: false,
    puntero: `x${enNumero(leido, 'rn')}`,
    dato: `x${enNumero(leido, 'rd')}`,
    suma: conSigno(enNumero(leido, 'inmediato'), 9),
    mueve,
  };
}

function deRiscv64(leido: Leida): Traslado {
  const larga = leido.largo === 4;
  const [funct3, opcode] = [enBits(leido, 'funct3'), enBits(leido, 'opcode')];
  const laCuenta = larga
    ? funct3 === '011' && (opcode === '0000011' || opcode === '0100011')
    : opcode === '00' && ['010', '011', '111'].includes(funct3);
  if (!laCuenta) throw new Error(`Esta lámina no cuenta «${leido.texto}»`);
  const escribe = larga ? opcode === '0100011' : funct3 === '111';
  const cuantos = funct3 === '010' ? 4 : 8;
  // En las cortas, los tres primeros bits valen 32, 16 y 8. Los otros dos dependen de lo que mida el dato.
  const pesos = [32, 16, 8, ...(cuantos === 4 ? [4, 64] : [128, 64])];
  const inmediato = enBits(leido, 'inmediato');
  const suma = larga
    ? conSigno(Number.parseInt(inmediato, 2), 12)
    : pesos.reduce((total, peso, lugar) => total + peso * Number(inmediato[lugar] ?? 0), 0);
  const suNombre = (id: string): string => deRiscv(enNumero(leido, id) + (larga ? 0 : 8));
  return {
    escribe,
    cuantos,
    conSigno: true,
    puntero: suNombre('rs1'),
    dato: suNombre(escribe ? 'rs2' : 'rd'),
    suma,
    mueve: 'nunca',
  };
}

function traslada(que: Traslado, antes: Situacion): Hecho {
  const { escribe, cuantos, puntero, dato, suma, mueve } = que;
  const apunta = valorDe(antes, puntero);
  const movido = apunta + BigInt(suma);
  const da = mueve === 'despues' ? apunta : movido;
  const desde = Number(da) - LISTA;
  const memoria = bytesDeLaLista(antes.lista);
  const direccion = {
    sumandos: [escrito(apunta), ...(mueve === 'despues' || suma === 0 ? [] : [sumando(BigInt(suma))])],
    da,
  };
  // Lo que queda fuera de la lista no está dibujado. Se sabe la dirección y nada más.
  if (desde < 0 || desde + cuantos > memoria.length)
    return { despues: antes, direccion, acceso: null, dato: null, cuentas: {}, noSePuede: null };
  const enElRegistro = BigInt.asUintN(8 * cuantos, valorDe(antes, dato));
  const enLaMemoria = numeroDe(memoria.slice(desde, desde + cuantos));
  const llega = que.conSigno ? BigInt.asUintN(64, BigInt.asIntN(8 * cuantos, enLaMemoria)) : enLaMemoria;
  const conDato = escribe
    ? { ...antes, lista: listaDe(memoria.toSpliced(desde, cuantos, ...bytesDe(enElRegistro, cuantos))) }
    : conRegistro(antes, dato, llega);
  return {
    despues: mueve === 'nunca' ? conDato : conRegistro(conDato, puntero, movido),
    direccion,
    acceso: { desde: Number(da), cuantos, escribe },
    dato: escribe ? enElRegistro : llega,
    cuentas: {
      [escribe ? elementoEn(Math.floor(desde / POR_ELEMENTO)) : dato]: '',
      ...(mueve === 'nunca' ? {} : { [puntero]: `${escrito(apunta)} ${sumando(BigInt(suma))}` }),
    },
    noSePuede: null,
  };
}

/** Lo que pasa al ejecutar esos bytes, estando así los registros y la lista. */
export function loQueHace(isa: Isa, bytes: readonly number[], antes: Situacion): Hecho {
  switch (isa) {
    case 'x86-64':
      return haceX86(bytes, antes);
    case 'aarch64':
      return traslada(deAarch64(leida(isa, bytes)), antes);
    case 'riscv64':
      return traslada(deRiscv64(leida(isa, bytes)), antes);
  }
}
