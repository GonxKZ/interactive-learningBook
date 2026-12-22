/** Todo lo que cuenta la mesa `bytes`: cada byte que se mueve, cada línea y lo que dice C. */
import type { Narracion } from '#dominio/laboratorios/nucleo/motor.ts';
import { hexadecimal, potenciaDeDos } from '../comun/bits.ts';
import type {
  Acceso,
  AccionDeBytes,
  AMano,
  EstadoDeBytes,
  HechoDeBytes,
  Linea,
  Orden,
  SucesoDeBytes,
  VariableDeBytes,
} from './estado.ts';
import { estaDefinido, type Regla, type Suelto } from './norma.ts';
import { literalEnC } from './literal.ts';
import { cuantosMueve, esImprimible, sonTexto } from './programa.ts';
import { bitsDe, bytesDe, comoSeLee, valorEscrito, type Tipo } from './tipos.ts';

export const direccionEscrita = (direccion: number): string => `\`0x${direccion.toString(16)}\``;
export const byteEscrito = (valor: number): string => `\`${hexadecimal(BigInt(valor), 8)}\``;
export const patronDeVariable = ({ tipo, patron }: VariableDeBytes): string =>
  `\`${hexadecimal(patron, bitsDe(tipo))}\``;

export const NOMBRES_DE_ORDEN: Readonly<Record<Orden, string>> = {
  little: 'little-endian',
  big: 'big-endian',
};

/** El carácter ASCII de un byte, o un punto si no se puede imprimir, como en `xxd`. */
export const caracterDe = (byte: number): string =>
  byte >= 0x20 && byte < 0x7f ? String.fromCharCode(byte) : '.';

/* El programa, escrito en C ----------------------------------------------------------------------- */

const sitio = (en: number): string => (en === 0 ? 'p' : `p + ${en}`);
const puntero = (tipo: Tipo, en: number): string => `*(${tipo} *)${en === 0 ? 'p' : `(p + ${en})`}`;

/** «(uint32_t)p[0] << 24 | (uint32_t)p[1] << 16 | …»: cada byte, a su sitio y juntos. */
function aMano(tipo: Tipo, en: number, como: AMano): string {
  const bytes = bytesDe(tipo);
  return Array.from({ length: bytes }, (_, lugar) => {
    const peso = como === 'primero-el-mas' ? bytes - 1 - lugar : lugar;
    // Antes de desplazar, un byte se convierte en `int`: hasta 16 posiciones cabe, y a partir de 24 ya no.
    const byte = 8 * peso >= 24 ? `(${tipo})p[${en + lugar}]` : `p[${en + lugar}]`;
    return peso === 0 ? byte : `${byte} << ${8 * peso}`;
  }).join(' | ');
}

const REDES: Readonly<Record<number, string>> = { 16: 'htons', 32: 'htonl', 64: 'htobe64' };

/** La línea tal como se escribe en C. Hace falta el estado para saber de qué tipo es cada variable. */
export function escribirLinea(estado: Pick<EstadoDeBytes, 'variables'>, linea: Linea): string {
  switch (linea.clase) {
    case 'declara':
      return `${linea.tipo} ${linea.nombre} = ${literalEnC(linea.tipo, linea.texto) ?? linea.texto};`;
    case 'guarda': {
      const { nombre, en, como } = linea;
      const tipo = estado.variables.find((una) => una.nombre === nombre)?.tipo ?? 'uint8_t';
      return como === 'memcpy'
        ? `memcpy(${sitio(en)}, &${nombre}, sizeof ${nombre});`
        : `${puntero(tipo, en)} = ${nombre};`;
    }
    case 'copia': {
      const { en, bytes } = linea;
      return sonTexto(bytes)
        ? `memcpy(${sitio(en)}, "${String.fromCharCode(...bytes)}", ${bytes.length});`
        : `memcpy(${sitio(en)}, (uint8_t[]){${bytes.map((byte) => hexadecimal(BigInt(byte), 8)).join(', ')}}, ${bytes.length});`;
    }
    case 'lee': {
      const { nombre, tipo, en, como } = linea;
      if (como === 'memcpy') return `${tipo} ${nombre}; memcpy(&${nombre}, ${sitio(en)}, sizeof ${nombre});`;
      if (como === 'puntero') return `${tipo} ${nombre} = ${puntero(tipo, en)};`;
      return `${tipo} ${nombre} = ${aMano(tipo, en, como)};`;
    }
    case 'a-red': {
      const suya = estado.variables.find((una) => una.nombre === linea.nombre);
      const funcion = REDES[suya === undefined ? 0 : bitsDe(suya.tipo)] ?? 'htons';
      return `${linea.nombre} = ${funcion}(${linea.nombre});`;
    }
  }
}

/* Los sucesos ------------------------------------------------------------------------------------- */

const susBits = (peso: number): string => `los bits ${8 * peso} a ${8 * peso + 7}`;

/** «el menos importante», «el más importante» o, para los de en medio, cuánto pesa o qué bits lleva. */
export function importancia(peso: number, tipo: Tipo): string {
  const de = bytesDe(tipo);
  if (de === 1) return 'el único';
  if (peso === 0) return 'el menos importante';
  if (peso === de - 1) return 'el más importante';
  return typeof comoSeLee(tipo) === 'string'
    ? `el que pesa ${potenciaDeDos(8 * peso)}`
    : `el que lleva ${susBits(peso)}`;
}

/** Qué hace un byte dentro de su número. En coma flotante no multiplica por nada: lleva una parte del patrón. */
export function queHaceElByte(peso: number, tipo: Tipo): string {
  const de = bytesDe(tipo);
  if (de === 1) return 'Es todo el número.';
  const cual = peso === 0 || peso === de - 1 ? `Es ${importancia(peso, tipo)}` : 'Está en medio';
  const como = comoSeLee(tipo);
  if (typeof como !== 'string') return `${cual}: lleva ${susBits(peso)} del patrón.`;
  const veces = `${cual}: se multiplica por ${potenciaDeDos(8 * peso)}`;
  return como === 'con-signo' && peso === de - 1
    ? `${veces}, y su primer bit resta en vez de sumar.`
    : `${veces}.`;
}

const seHabiaEscrito = (tipo: Tipo | Suelto | null): string => {
  if (tipo === 'bytes') return 'se habían escrito unos bytes sueltos, un array de `uint8_t`';
  return `se había escrito ${tipo === 'texto' ? 'un texto, un array de `char`' : `un \`${tipo ?? ''}\``}`;
};

function contarNorma({ regla, con, direccion, lee, habia }: HechoDeBytes & { tipo: 'norma' }): string {
  const tipo = con === null ? '' : `\`${con}\``;
  switch (regla) {
    case 'copia':
      return 'C lo define siempre. `memcpy` copia los bytes de uno en uno, y no le importa ni de qué tipo son ni si la dirección es múltiplo de algo.';
    case 'byte-a-byte':
      return lee
        ? 'C lo define siempre, porque los bytes se leen de uno en uno, y cualquier objeto se puede leer así.'
        : 'C lo define siempre, porque un byte se puede escribir suelto en cualquier sitio. Escribirlo así no le da un tipo a la memoria.';
    case 'su-tipo':
      return lee
        ? `C lo define: ahí ${seHabiaEscrito(habia)}, y con ${tipo} se puede leer.`
        : `C lo define, porque ${direccionEscrita(direccion)} es múltiplo de ${con === null ? 1 : bytesDe(con)}. Desde ahora esos bytes son un ${tipo}.`;
    case 'sin-tipo':
      return `C lo define: es memoria pedida con \`calloc\`, nadie le ha dado un tipo todavía, y se puede leer como ${tipo}.`;
    case 'desalineado':
      return `Para C es comportamiento indefinido. Un puntero a ${tipo} tiene que apuntar a un múltiplo de ${con === null ? 1 : bytesDe(con)}, y ${direccionEscrita(direccion)} no lo es. x86-64 lo hace igual, pero el compilador puede dar por hecho que esto no pasa.`;
    case 'otro-tipo':
      return `Para C es comportamiento indefinido. Ahí ${seHabiaEscrito(habia)}, y no se puede leer con ${tipo} a través de un puntero. El número que se ve es el que dan los bytes. El compilador puede dar otro.`;
    case 'a-caballo':
      return `C no lo deja claro. Ahí hay trozos de un \`${habia ?? ''}\` que empieza en otra dirección, y la regla solo habla de leer un objeto entero. El número que se ve es el que dan los bytes.`;
  }
}

function contar(suceso: SucesoDeBytes): string {
  switch (suceso.tipo) {
    case 'byte-guardado': {
      const { linea, con, direccion, valor, peso } = suceso;
      return `En ${direccionEscrita(direccion)} se escribe ${byteEscrito(valor)}, ${importancia(peso, con)} de \`${linea.nombre}\`.`;
    }
    case 'byte-copiado': {
      const { direccion, valor } = suceso;
      const letra = esImprimible(valor) ? `, la «${caracterDe(valor)}»` : '';
      return `En ${direccionEscrita(direccion)} se escribe ${byteEscrito(valor)}${letra}.`;
    }
    case 'byte-leido': {
      const { linea, orden, direccion, valor, peso } = suceso;
      const quien =
        linea.como === 'memcpy' || linea.como === 'puntero'
          ? `Para una máquina ${NOMBRES_DE_ORDEN[orden]}`
          : 'En esta cuenta';
      return `En ${direccionEscrita(direccion)} hay ${byteEscrito(valor)}. ${quien} es ${importancia(peso, linea.tipo)} de \`${linea.nombre}\`.`;
    }
    case 'declarada': {
      const { variable } = suceso;
      return `\`${variable.nombre}\` vale ${valorEscrito(variable.tipo, variable.patron)}, que en bits es ${patronDeVariable(variable)}. Como número, sus bytes no tienen orden. El orden aparece al guardarlo en la memoria.`;
    }
    case 'leida': {
      const { variable } = suceso;
      return `\`${variable.nombre}\` es ${patronDeVariable(variable)}, y como \`${variable.tipo}\` vale ${valorEscrito(variable.tipo, variable.patron)}.`;
    }
    case 'a-red': {
      const { orden, antes, despues } = suceso;
      return orden === 'little'
        ? `Los bytes de \`${antes.nombre}\` se dan la vuelta: ${patronDeVariable(antes)} pasa a ser ${patronDeVariable(despues)}. Como número ya no vale para nada, pero al guardarlo sus bytes quedarán en el orden de la red.`
        : `En una máquina big-endian no hay nada que hacer, porque ya guarda los números en el orden de la red. \`${antes.nombre}\` sigue siendo ${patronDeVariable(antes)}.`;
    }
    case 'norma':
      return contarNorma(suceso);
    case 'orden-elegido':
      return `Ahora el programa se ejecuta en una máquina ${NOMBRES_DE_ORDEN[suceso.orden]}. Vuelve al principio.`;
    case 'linea-cambiada':
      return 'La línea queda cambiada. El programa vuelve al principio.';
    case 'bit-cambiado': {
      const { direccion, bit, valor } = suceso;
      return `Cambia el bit ${bit} del byte ${direccionEscrita(direccion)}, que ahora vale ${byteEscrito(valor)}.`;
    }
    case 'mirando':
      return `Las lecturas empiezan ahora en ${direccionEscrita(suceso.direccion)}.`;
    case 'desde-el-principio':
      return 'El programa vuelve al principio, con la tira a cero.';
    case 'no-procede':
      return suceso.motivo;
  }
}

export const narrar = (suceso: SucesoDeBytes): Narracion => ({
  texto: contar(suceso),
  piezas: suceso.piezas ?? [],
});

/* Las acciones ------------------------------------------------------------------------------------ */

export const NOMBRES_DE_ACCESO: Readonly<Record<Acceso | AMano, string>> = {
  memcpy: 'con `memcpy`',
  puntero: 'con un puntero de su tipo',
  'primero-el-mas': 'byte a byte, con el primero como el más importante',
  'primero-el-menos': 'byte a byte, con el primero como el menos importante',
};

function describirPaso(estado: EstadoDeBytes): string {
  const linea = estado.lineas[estado.linea];
  if (linea === undefined) return 'El programa ha terminado';
  const cuantos = cuantosMueve(estado, linea);
  const cual = cuantos > 1 ? ` ${estado.hechos + 1} de ${cuantos}` : '';
  switch (linea.clase) {
    case 'declara':
      return `Dar su valor a \`${linea.nombre}\``;
    case 'a-red':
      return `Pasar \`${linea.nombre}\` al orden de la red`;
    case 'guarda':
      return `Guardar el byte${cual} de \`${linea.nombre}\``;
    case 'copia':
      return `Copiar el byte${cual}`;
    case 'lee':
      return `Leer el byte${cual} de \`${linea.nombre}\``;
  }
}

export function describir(accion: AccionDeBytes, estado: EstadoDeBytes): string {
  switch (accion.tipo) {
    case 'paso':
      return describirPaso(estado);
    case 'terminar-linea':
      return estado.linea < estado.lineas.length
        ? `Acabar la línea ${estado.linea + 1} de una vez`
        : 'El programa ha terminado';
    case 'reiniciar':
      return 'Volver al principio del programa';
    case 'cambiar-orden':
      return `Ejecutarlo en una máquina ${NOMBRES_DE_ORDEN[accion.orden]}`;
    case 'escribir':
      return `Escribir otro valor en la línea ${accion.linea + 1}`;
    case 'cambiar-tipo':
      return `Usar \`${accion.nuevo}\` en la línea ${accion.linea + 1}`;
    case 'mover':
      return `Mover la línea ${accion.linea + 1} al byte ${accion.en} de la tira`;
    case 'cambiar-acceso':
      return `Hacer la línea ${accion.linea + 1} ${NOMBRES_DE_ACCESO[accion.como]}`;
    case 'alternar-bit':
      return `Cambiar el bit ${accion.bit} del byte ${accion.byte} de la tira`;
    case 'mirar':
      return `Leer desde el byte ${accion.en} de la tira`;
  }
}

/** Lo que dice C de una línea ya hecha, en dos palabras. */
export const veredictoCorto = (regla: Regla | null): string =>
  regla === null
    ? 'sin decidir'
    : regla === 'a-caballo'
      ? 'no está claro'
      : estaDefinido(regla)
        ? 'definido'
        : 'comportamiento indefinido';
