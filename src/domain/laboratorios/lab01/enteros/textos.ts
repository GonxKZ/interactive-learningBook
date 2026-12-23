/** Cómo se cuentan en español las acciones y los sucesos de la mesa `enteros`. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  binarioAgrupado,
  bitDe,
  cabe,
  decimal,
  hexadecimal,
  leer,
  leerConSigno,
  potenciaDeDos,
} from '../comun/bits.ts';
import type { Giro, Movimiento, OperacionDeEnteros, OperacionDirecta } from './cuenta.ts';
import type {
  AccionDeEnteros,
  CuentaTerminada,
  EstadoDeEnteros,
  Operando,
  SucesoDeEnteros,
} from './estado.ts';
import { acarreoSinDefinir, cuentaEfectiva, type Bandera, type Banderas } from './maquina.ts';

interface NombreDeOperacion {
  /** La instrucción de x86-64, o `null` si no hace falta ninguna. */
  readonly instruccion: string | null;
  readonly verbo: string;
}

export const NOMBRES: Readonly<Record<OperacionDeEnteros, NombreDeOperacion>> = {
  add: { instruccion: 'ADD', verbo: 'Sumar' },
  sub: { instruccion: 'SUB', verbo: 'Restar' },
  cmp: { instruccion: 'CMP', verbo: 'Comparar' },
  neg: { instruccion: 'NEG', verbo: 'Cambiar de signo' },
  not: { instruccion: 'NOT', verbo: 'Invertir los bits' },
  and: { instruccion: 'AND', verbo: 'Y bit a bit' },
  or: { instruccion: 'OR', verbo: 'O bit a bit' },
  xor: { instruccion: 'XOR', verbo: 'O exclusivo bit a bit' },
  mul: { instruccion: 'MUL', verbo: 'Multiplicar sin signo' },
  imul: { instruccion: 'IMUL', verbo: 'Multiplicar con signo' },
  div: { instruccion: 'DIV', verbo: 'Dividir sin signo' },
  idiv: { instruccion: 'IDIV', verbo: 'Dividir con signo' },
  shl: { instruccion: 'SHL', verbo: 'Desplazar a la izquierda' },
  shr: { instruccion: 'SHR', verbo: 'Desplazar a la derecha metiendo ceros' },
  sar: { instruccion: 'SAR', verbo: 'Desplazar a la derecha copiando el signo' },
  rol: { instruccion: 'ROL', verbo: 'Rotar a la izquierda' },
  ror: { instruccion: 'ROR', verbo: 'Rotar a la derecha' },
  movsx: { instruccion: 'MOVSX', verbo: 'Ensanchar copiando el signo' },
  movzx: { instruccion: 'MOVZX', verbo: 'Ensanchar metiendo ceros' },
  truncar: { instruccion: null, verbo: 'Quedarse con los bits de abajo' },
};

/** «ADD»; «Quedarse con los bits de abajo» si no hay instrucción. */
export const instruccionDe = (operacion: OperacionDeEnteros): string =>
  NOMBRES[operacion].instruccion ?? NOMBRES[operacion].verbo;

const nombreCompleto = (operacion: OperacionDeEnteros): string => {
  const { instruccion, verbo } = NOMBRES[operacion];
  return instruccion === null ? verbo : `${verbo} (${instruccion})`;
};

export const esUnaria = (operacion: OperacionDeEnteros): boolean =>
  operacion === 'neg' ||
  operacion === 'not' ||
  operacion === 'movsx' ||
  operacion === 'movzx' ||
  operacion === 'truncar';

const letra = (operando: Operando): string => operando.toUpperCase();

const limpiar = (texto: string): string => texto.trim().replaceAll('`', '');

const posiciones = (cuantas: number): string => `${cuantas} ${cuantas === 1 ? 'posición' : 'posiciones'}`;

/** «128 sin signo y −128 con signo», o un solo número si las dos lecturas coinciden. */
export function dosLecturas(patron: bigint, anchura: number): string {
  const [sinSigno, conSigno] = [patron, leerConSigno(patron, anchura)];
  return sinSigno === conSigno
    ? `${decimal(sinSigno)}, con signo o sin él`
    : `${decimal(sinSigno)} sin signo y ${decimal(conSigno)} con signo`;
}

export function describir(accion: AccionDeEnteros, estado: EstadoDeEnteros): string {
  switch (accion.tipo) {
    case 'paso':
      return describirPaso(estado);
    case 'completar':
      return `Terminar la cuenta de golpe`;
    case 'reiniciar':
      return 'Volver a empezar la cuenta';
    case 'alternar-bit':
      return `Cambiar el bit ${accion.posicion} de ${letra(accion.operando)}`;
    case 'escribir': {
      const texto = limpiar(accion.texto);
      return texto === ''
        ? `Dejar en blanco ${letra(accion.operando)}`
        : `Escribir \`${texto}\` en ${letra(accion.operando)}`;
    }
    case 'cambiar-operacion':
      return `Elegir otra operación: ${nombreCompleto(accion.operacion)}`;
    case 'cambiar-signo':
      return `Declarar ${letra(accion.operando)} ${accion.signo === 'con-signo' ? 'con signo' : 'sin signo'} en C`;
  }
}

function describirPaso({ cuenta, operacion, final, anchura }: EstadoDeEnteros): string {
  if (final !== null) return 'Seguir con una cuenta que ya ha terminado';
  switch (cuenta.clase) {
    case 'sumar':
      return cuenta.resta && !cuenta.invertido
        ? `Invertir los bits de ${operacion === 'neg' ? 'A' : 'B'} y poner un 1 de acarreo`
        : `Sumar la columna ${cuenta.columna}`;
    case 'multiplicar': {
      if (bitDe(cuenta.b, cuenta.columna) === 0)
        return `Saltar la columna ${cuenta.columna}: ese bit de B es 0`;
      const verbo = cuenta.conSigno && cuenta.columna === anchura - 1 ? 'Restar' : 'Sumar';
      return `${verbo} A desplazada ${posiciones(cuenta.columna)}`;
    }
    case 'dividir':
      if (cuenta.divisor === 0n) return 'Dividir entre cero';
      if (!cuenta.sinSignos) return 'Quitar los signos antes de dividir';
      if (cuenta.columna === anchura) return 'Poner los signos al cociente y al resto';
      return `Bajar el bit ${anchura - 1 - cuenta.columna} de A`;
    case 'desplazar':
      return cuenta.total === 0
        ? 'Desplazar cero posiciones'
        : `Mover los bits una posición (${cuenta.hechas + 1} de ${cuenta.total})`;
    case 'directa':
      return nombreCompleto(operacion);
  }
}

const DE_DONDE: Readonly<Record<Giro, string>> = {
  shl: 'por la derecha entra un 0',
  shr: 'por la izquierda entra un 0',
  sar: 'por la izquierda entra una copia del bit de signo',
  rol: 'vuelve a entrar por la derecha',
  ror: 'vuelve a entrar por la izquierda',
};

/** Por qué se mueven menos posiciones de las que pide B, o `null` si se mueven todas. */
export function recorteDeLaCuenta(pedidas: bigint, total: number, anchura: number): string | null {
  if (pedidas === BigInt(total)) return null;
  const mira = anchura === 64 ? 'seis' : 'cinco';
  return `En B hay un ${decimal(pedidas)}, pero el procesador solo mira sus ${mira} bits de abajo, que valen ${total}.`;
}

function contarMovimiento(movimiento: Movimiento, operacion: OperacionDeEnteros, anchura: number): string {
  switch (movimiento.tipo) {
    case 'invertir': {
      const pasa = `pasa de \`${binarioAgrupado(movimiento.antes, anchura)}\` a \`${binarioAgrupado(movimiento.despues, anchura)}\`, y el 1 entra como acarreo`;
      return operacion === 'neg'
        ? `El opuesto de un número se consigue invirtiendo sus bits y sumando 1. A ${pasa}.`
        : `Restar B es sumar su opuesto, que se consigue invirtiendo sus bits y sumando 1. B ${pasa}.`;
    }
    case 'columna': {
      const { columna, x, y, entra, escribe, sale } = movimiento;
      const cuentas = `Columna ${columna}: ${x} + ${y}${entra === 1 ? ' + 1 de acarreo' : ''} = ${x + y + entra}.`;
      const ultima = columna === anchura - 1;
      if (sale === 0) return `${cuentas} Se escribe ${escribe} y no hay acarreo.`;
      return ultima
        ? `${cuentas} Se escribe ${escribe}, y el acarreo no tiene otra columna a la que ir.`
        : `${cuentas} Se escribe ${escribe} y pasa 1 a la columna ${columna + 1}.`;
    }
    case 'copia': {
      const { columna, bit, copia, seResta, producto } = movimiento;
      const doble = 2 * anchura;
      if (bit === 0) return `El bit ${columna} de B es 0, así que no se suma nada.`;
      const lleva = `Van \`${hexadecimal(producto, doble)}\`.`;
      return seResta
        ? `El bit ${columna} de B es el de signo y pesa −${potenciaDeDos(columna)}, así que esta copia de A (\`${hexadecimal(copia, doble)}\`) se resta. ${lleva}`
        : `El bit ${columna} de B es 1: se suma A desplazada ${posiciones(columna)}, \`${hexadecimal(copia, doble)}\`. ${lleva}`;
    }
    case 'quitar-signos':
      return `Se divide sin signos, ${decimal(movimiento.dividendo)} entre ${decimal(movimiento.divisor)}, y se ponen al final.`;
    case 'bajar-bit': {
      const { posicion, bit, tanteo, divisor, cabe: entra, resto } = movimiento;
      const baja = `Baja el bit ${posicion} de A, que es ${bit}, y el resto pasa a ser ${decimal(tanteo)}.`;
      return entra
        ? `${baja} El ${decimal(divisor)} cabe: el cociente gana un 1 y ${resto === 1n ? 'sobra' : 'sobran'} ${decimal(resto)}.`
        : `${baja} El ${decimal(divisor)} no cabe y el cociente gana un 0.`;
    }
    case 'poner-signos':
      return `Se ponen los signos: el cociente queda en ${decimal(movimiento.cociente)} y el resto en ${decimal(movimiento.resto)}, con el signo de A.`;
    case 'entre-cero':
      return 'El divisor es cero y no hay cociente que valga.';
    case 'cociente-no-cabe':
      return `El cociente sería ${decimal(movimiento.cociente)}, y el mayor número con signo de ${anchura} bits es ${decimal(movimiento.cociente - 1n)}. No cabe.`;
    case 'desplazar': {
      const { como, pedidas, hechas, total, sale, patron } = movimiento;
      const alAcarreo = como !== 'rol' && como !== 'ror' && !acarreoSinDefinir(como, anchura, pedidas);
      const sigue = alAcarreo ? `hacia el acarreo (CF) y ${DE_DONDE[como]}` : `y ${DE_DONDE[como]}`;
      const recorte = hechas === 1 ? recorteDeLaCuenta(pedidas, total, anchura) : null;
      return `${recorte === null ? '' : `${recorte} `}Posición ${hechas} de ${total}: sale un ${sale} ${sigue}. Queda \`${binarioAgrupado(patron, anchura)}\`.`;
    }
    case 'no-mover':
      return `${recorteDeLaCuenta(movimiento.pedidas, 0, anchura) ?? 'En B hay un 0.'} No se mueve nada.`;
    case 'directa':
      return contarDirecta(movimiento.operacion);
  }
}

function contarDirecta(operacion: OperacionDirecta): string {
  switch (operacion) {
    case 'not':
      return 'Cada bit de A cambia: los unos pasan a cero y los ceros, a uno.';
    case 'and':
      return 'En cada columna queda un 1 solo si los dos bits son 1.';
    case 'or':
      return 'En cada columna queda un 1 si alguno de los dos bits es 1.';
    case 'xor':
      return 'En cada columna queda un 1 si los dos bits son distintos.';
    case 'movsx':
      return 'Los bits de A se copian abajo, y los nuevos se rellenan con copias de su bit más alto.';
    case 'movzx':
      return 'Los bits de A se copian abajo, y los nuevos se rellenan con ceros.';
    case 'truncar':
      return 'Se copian los bits de abajo y el resto se pierde.';
  }
}

/** Las cuentas exactas, sin límite de bits, que contestan a las dos preguntas del acarreo y el desbordamiento. */
export function cuentaExacta(
  operacion: OperacionDeEnteros,
  anchura: number,
  a: bigint,
  b: bigint,
): { readonly sinSigno: bigint; readonly conSigno: bigint } | null {
  const con = (x: bigint): bigint => leerConSigno(x, anchura);
  switch (operacion) {
    case 'add':
      return { sinSigno: a + b, conSigno: con(a) + con(b) };
    case 'sub':
    case 'cmp':
      return { sinSigno: a - b, conSigno: con(a) - con(b) };
    case 'neg':
      return { sinSigno: -a, conSigno: -con(a) };
    case 'not':
    case 'and':
    case 'or':
    case 'xor':
    case 'mul':
    case 'imul':
    case 'div':
    case 'idiv':
    case 'shl':
    case 'shr':
    case 'sar':
    case 'rol':
    case 'ror':
    case 'movsx':
    case 'movzx':
    case 'truncar':
      return null;
  }
}

function porQueLasBanderas({ operacion, anchura, a, b, banderas }: CuentaTerminada): string {
  const exactas = cuentaExacta(operacion, anchura, a, b);
  if (exactas !== null) {
    const { sinSigno, conSigno } = exactas;
    const cf =
      sinSigno < 0n
        ? 'porque sin signo el resultado sería negativo'
        : `porque sin signo la cuenta es ${decimal(sinSigno)}, que ${cabe(sinSigno, anchura, 'sin-signo') ? 'cabe' : 'no cabe'}`;
    const of = `porque con signo es ${decimal(conSigno)}, que ${cabe(conSigno, anchura, 'con-signo') ? 'cabe' : 'no cabe'}`;
    return `El acarreo (CF) queda en ${String(banderas.cf)}, ${cf}. El desbordamiento (OF) queda en ${String(banderas.of)}, ${of}.`;
  }
  switch (operacion) {
    case 'mul':
    case 'imul': {
      const signo = operacion === 'mul' ? 'sin-signo' : 'con-signo';
      const producto = leer(a, anchura, signo) * leer(b, anchura, signo);
      return banderas.cf === 1
        ? `CF y OF se encienden las dos, porque ${decimal(producto)} no cabe en la mitad baja.`
        : `CF y OF quedan apagadas, porque ${decimal(producto)} cabe en la mitad baja.`;
    }
    case 'div':
    case 'idiv':
      return 'Las cuatro banderas quedan sin definir.';
    case 'and':
    case 'or':
    case 'xor':
      return 'CF y OF quedan siempre a 0.';
    case 'shl':
    case 'shr':
    case 'sar':
    case 'rol':
    case 'ror': {
      if (cuentaEfectiva(anchura, b) === 0) return 'Las banderas se quedan como estaban.';
      if (acarreoSinDefinir(operacion, anchura, b)) {
        return 'CF y OF quedan sin definir. CF, porque se han movido tantas posiciones como bits hay, o más. OF, porque solo está definida cuando se mueve una.';
      }
      const cf = `CF guarda el último bit que ha salido, un ${String(banderas.cf)}`;
      return cuentaEfectiva(anchura, b) === 1
        ? `${cf}, y OF queda en ${String(banderas.of)}.`
        : `${cf}. OF solo está definida cuando se mueve una posición.`;
    }
    case 'add':
    case 'sub':
    case 'cmp':
    case 'neg':
    case 'not':
    case 'movsx':
    case 'movzx':
    case 'truncar':
      return 'Las banderas se quedan como estaban.';
  }
}

function contarFinal(cuenta: CuentaTerminada): string {
  const { operacion, anchura, anchuraResultado, a, b, final } = cuenta;
  if (final.excepcion) {
    return 'El procesador no guarda nada. Lanza una excepción, el error de división (#DE), y Linux la convierte en una señal, SIGFPE, que mata al programa si nadie la recoge.';
  }
  const banderas = porQueLasBanderas(cuenta);
  const { resultado, otraMitad } = final;
  if (resultado === null) return `CMP tira la diferencia y se queda con las banderas. ${banderas}`;
  const queda = `Queda \`${hexadecimal(resultado, anchuraResultado)}\`: ${dosLecturas(resultado, anchuraResultado)}.`;
  if (otraMitad === null) return `${queda} ${banderas}`;
  const signo = operacion === 'mul' || operacion === 'div' ? 'sin-signo' : 'con-signo';
  if (operacion === 'mul' || operacion === 'imul') {
    const producto = leer(a, anchura, signo) * leer(b, anchura, signo);
    return `El producto es ${decimal(producto)}. En la mitad baja queda \`${hexadecimal(resultado, anchura)}\` y en la alta, \`${hexadecimal(otraMitad, anchura)}\`. ${banderas}`;
  }
  return `El cociente es ${decimal(leer(resultado, anchura, signo))} y el resto, ${decimal(leer(otraMitad, anchura, signo))}. ${banderas}`;
}

function contar(suceso: SucesoDeEnteros): string {
  switch (suceso.tipo) {
    case 'movimiento':
      return contarMovimiento(suceso.movimiento, suceso.operacion, suceso.anchura);
    case 'terminada':
      return contarFinal(suceso.cuenta);
    case 'lenguaje':
      return `En C es \`${suceso.veredicto.expresion}\`. ${suceso.veredicto.explicacion}`;
    case 'operando-cambiado': {
      const { operando, posicion, patron, anchura, recortado } = suceso;
      const vale = `vale ${dosLecturas(patron, anchura)}`;
      if (posicion !== null) {
        return `El bit ${posicion} de ${letra(operando)} pasa a ${bitDe(patron, posicion)}. Ahora ${letra(operando)} ${vale}.`;
      }
      return recortado === null
        ? `${letra(operando)} es \`${hexadecimal(patron, anchura)}\` y ${vale}.`
        : `${decimal(recortado)} no cabe en ${anchura} bits. Se guardan los de abajo, \`${hexadecimal(patron, anchura)}\`, y ${letra(operando)} ${vale}.`;
    }
    case 'operacion-elegida':
      return `La cuenta es ahora «${nombreCompleto(suceso.operacion)}», con los mismos bits en A y B.`;
    case 'tipo-cambiado':
      return `En C, ${letra(suceso.operando)} es ahora un \`${suceso.nombre}\`. Sus bits no cambian, ni lo que hace el procesador.`;
    case 'desde-el-principio':
      return 'La cuenta vuelve a empezar con los mismos operandos.';
    case 'no-procede':
      return suceso.motivo;
  }
}

export function narrar(suceso: SucesoDeEnteros): Narracion {
  const texto = contar(suceso);
  return suceso.piezas === undefined ? { texto } : { texto, piezas: suceso.piezas };
}

/** «CF = 1, OF = 0, SF = 0 y ZF = 1». */
export function banderasEnFila({ cf, of, sf, zf }: Banderas): string {
  const valor = (bandera: Bandera): string => (bandera === 'indefinida' ? '?' : String(bandera));
  return `CF = ${valor(cf)}, OF = ${valor(of)}, SF = ${valor(sf)}, ZF = ${valor(zf)}`;
}
