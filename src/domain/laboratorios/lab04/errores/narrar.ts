/** Las frases con las que la mesa `errores` cuenta lo que pasa. */
import { cantidad, enumerar, hexadecimal, numero } from '../comun/textos.ts';
import { BYTES_DE_UNA_CAPACIDAD } from './capacidades.ts';
import { CASILLA } from './generaciones.ts';
import type { Aviso, Final, Hecho, Vecino } from './hechos.ts';
import { escribirEnC } from './programa.ts';
import type { Falta as FaltaEnC, Instruccion } from './programa.ts';
import type { Memoria } from './protecciones.ts';
import { DESPLAZAMIENTO, LIBERADA, direccionDeSombra } from './sombra.ts';

export type Clase = Memoria['clase'];

/** Lo que hace mal el programa: según C o según la máquina en la que se ejecuta. */
export type Falta =
  | FaltaEnC
  /** Usa lo que devolvió un `malloc` que no encontró sitio. */
  | 'malloc-sin-mirar'
  /** Guarda un puntero donde solo cabe uno de 8 bytes. */
  | 'puntero-de-8';

export const NOMBRES: Readonly<Record<Clase, string>> = {
  nada: 'Sin protección',
  sombra: 'AddressSanitizer',
  valores: 'MemorySanitizer',
  generaciones: 'Handles con generación',
  capacidades: 'CHERI',
};

const bytes = (cuantos: number): string => cantidad(cuantos, 'byte', 'bytes');
const elBloque = (nombre: string): string => `el bloque ${nombre}`;
export const enHexadecimal = (byte: number): string => byte.toString(16).padStart(2, '0');

/** Dónde está algo, con las palabras de cada protección. */
export function sitio(clase: Clase, direccion: number): string {
  if (clase === 'nada' || clase === 'capacidades') return `el byte ${numero(direccion)} del montón`;
  if (clase === 'generaciones') return `el hueco ${numero(Math.floor(direccion / CASILLA))}`;
  return `\`${hexadecimal(direccion)}\``;
}

export const FALTAS_EN_CORTO: Readonly<Record<Falta, string>> = {
  'uso-tras-liberar': 'Uso tras liberar',
  'doble-liberacion': 'Doble liberación',
  'fuera-del-bloque': 'Se sale del bloque',
  'sin-inicializar': 'Lee lo que nadie ha escrito',
  fuga: 'Está bien para C. Es una fuga',
  'puntero-nulo': 'Usa un puntero nulo',
  'puntero-caducado': 'Usa un puntero que ya no vale',
  'malloc-sin-mirar': 'No mira si `malloc` ha fallado',
  'puntero-de-8': 'Da por hecho que un puntero mide 8 bytes',
};

const FALTAS: Readonly<Record<Falta, (variable: string) => string>> = {
  'uso-tras-liberar': (variable) =>
    `El bloque de \`${variable}\` ya estaba liberado, así que esto es un uso tras liberar.`,
  'doble-liberacion': (variable) =>
    `El bloque de \`${variable}\` ya estaba liberado: es una doble liberación.`,
  'fuera-del-bloque': (variable) => `Se sale del bloque de \`${variable}\`: es un acceso fuera de límites.`,
  'sin-inicializar': (variable) =>
    `Decide con bytes de \`${variable}\` a los que no ha dado ningún valor: es una lectura sin inicializar.`,
  fuga: () => 'Quedan bloques vivos a los que ya no llega ningún puntero: es una fuga.',
  'puntero-nulo': (variable) => `\`${variable}\` es \`NULL\` y no lleva a ningún bloque.`,
  'puntero-caducado': (variable) =>
    `El bloque de \`${variable}\` ya no existe, y para C su dirección tampoco vale: copiarla ya es comportamiento indefinido. Aquí no pasa nada, y ninguna protección lo mira.`,
  'malloc-sin-mirar': (variable) =>
    `\`${variable}\` vale \`NULL\` donde no había sitio para su bloque, y el programa no ha mirado qué le devolvió \`malloc\`.`,
  'puntero-de-8': (variable) =>
    `Da por hecho que un puntero mide 8 bytes, y C no lo promete. En CHERI mide 16, y el bloque de \`${variable}\` se queda corto.`,
};

/** La variable cuyo bloque usa una instrucción. */
export function variableDe(instruccion: Instruccion): string {
  switch (instruccion.tipo) {
    case 'copiar':
      return instruccion.de;
    case 'enlazar':
      return instruccion.en;
    case 'terminar':
      return '';
    case 'pedir':
    case 'liberar':
    case 'olvidar':
    case 'escribir':
    case 'texto':
    case 'leer':
    case 'tomar':
    case 'soltar':
      return instruccion.variable;
  }
}

/** La línea que se ejecuta y, si tiene un error, cuál. */
export function contarInstruccion(instruccion: Instruccion, falta: Falta | null): string {
  const linea = `Se ejecuta \`${escribirEnC(instruccion)}\`.`;
  if (falta === null) return linea;
  const suya =
    falta === 'puntero-caducado' && instruccion.tipo === 'enlazar'
      ? instruccion.variable
      : variableDe(instruccion);
  return `${linea} ${FALTAS[falta](suya)}`;
}

function contarVecino(vecino: Vecino, haciendo: 'pisa' | 'lee'): string {
  const verbo = haciendo === 'pisa' ? 'Pisa' : 'Lee';
  switch (vecino.clase) {
    case 'datos':
      return `${verbo} datos del bloque ${vecino.bloque}, que es de otro.`;
    case 'cabecera':
      return `${verbo} la cabecera del bloque ${vecino.bloque}, donde el asignador apunta cuánto mide.`;
    case 'libre':
      return haciendo === 'pisa'
        ? `Cae dentro del bloque ${vecino.bloque}, que está libre, y ahí el asignador guarda sus enlaces.`
        : `Es lo que ha quedado en el bloque ${vecino.bloque}, que está libre.`;
    case 'nada':
      return `${haciendo === 'pisa' ? 'Cae' : 'Lee'} en sitio que no es de nadie.`;
  }
}

const juntar = (...frases: readonly string[]): string => frases.filter((frase) => frase !== '').join(' ');

function contarEntrega(clase: Clase, hecho: Extract<Hecho, { tipo: 'entrega' }>): string {
  const { variable, bloque, bytes: cuantos, direccion, antesDe, alMismoTiempoQue } = hecho;
  const donde =
    clase === 'generaciones' ? sitio(clase, direccion) : `${bytes(cuantos)} en ${sitio(clase, direccion)}`;
  const recibe = `\`${variable}\` recibe ${donde}: es el bloque ${bloque}.`;
  if (alMismoTiempoQue !== null) {
    return juntar(
      recibe,
      `Es el mismo sitio que ${elBloque(alMismoTiempoQue)}, que sigue vivo. Los dos creen que es suyo.`,
    );
  }
  const ultimo = antesDe.at(-1);
  return juntar(recibe, ultimo === undefined ? '' : `Ahí estuvo antes ${elBloque(ultimo)}.`);
}

function contarBarrido({ anuladas, copiasEn }: Extract<Hecho, { tipo: 'barrido' }>): string {
  const copias = [...new Set(copiasEn)].map((bloque) => {
    const suyas = copiasEn.filter((otro) => otro === bloque).length;
    return `${suyas === 1 ? 'a la copia guardada' : `a las ${suyas} copias guardadas`} en ${elBloque(bloque)}`;
  });
  const quienes = [`a ${enumerar(anuladas.map((una) => `\`${una}\``))}`, ...copias];
  return `Barre la memoria y le quita la etiqueta ${quienes.join(', y también ')}. Lo liberado ya se puede entregar.`;
}

/** Lo que ha pasado en la memoria de una protección, que hasta ahora se ha negado `negativas` veces. */
export function contarHecho(clase: Clase, hecho: Hecho, negativas: number): string {
  switch (hecho.tipo) {
    case 'entrega':
      return contarEntrega(clase, hecho);
    case 'sin-sitio':
      return `No quedan ${bytes(hecho.bytes)} seguidos, así que \`malloc\` devuelve \`NULL\`.`;
    case 'libera':
      return `${elBloque(hecho.bloque).replace('el', 'El')} queda libre, y \`${hecho.variable}\` sigue guardando lo mismo que antes.`;
    case 'libera-de-otro':
      return hecho.bloque === null
        ? `Nadie lo comprueba, y el mismo sitio entra otra vez en la lista de libres.`
        : `Quien vive ahora en ese sitio es ${elBloque(hecho.bloque)}, y es el que se libera.`;
    case 'cabecera-pisada':
      return `La cabecera dice un tamaño que no existe. El bloque no entra en ninguna lista y su sitio se pierde.`;
    case 'libera-nulo':
      return `\`${hecho.variable}\` es \`NULL\`, y \`free(NULL)\` no hace nada.`;
    case 'cuarentena':
      return `Su sitio se queda en cuarentena: por ahora no se le da a nadie.`;
    case 'copia':
      return `\`${hecho.a}\` y \`${hecho.de}\` llevan ahora al mismo sitio.`;
    case 'olvida':
      return `\`${hecho.variable}\` deja de llevar a ninguna parte.`;
    case 'escribe':
      return juntar(
        `Escribe ${bytes(hecho.bytes)} a partir del byte ${numero(hecho.desde)} de \`${hecho.variable}\`.`,
        ...hecho.pisa.map((vecino) => contarVecino(vecino, 'pisa')),
      );
    case 'lee':
      return juntar(`Lee ${numero(hecho.valor)}.`, ...hecho.de.map((vecino) => contarVecino(vecino, 'lee')));
    case 'cuenta':
      return juntar(
        `La cuenta del bloque de \`${hecho.variable}\` pasa de ${numero(hecho.antes)} a ${numero(hecho.ahora)}.`,
        ...hecho.de.map((vecino) => contarVecino(vecino, 'pisa')),
      );
    case 'enlaza':
      return `Dentro del bloque de \`${hecho.en}\` queda guardado lo que vale \`${hecho.variable}\`.`;
    case 'cambia-de-generacion':
      return `El hueco ${numero(hecho.hueco)} pasa a la generación ${numero(hecho.generacion)}.`;
    case 'retira-el-hueco':
      return `Su contador no tiene más números, así que el hueco ${numero(hecho.hueco)} no se vuelve a entregar.`;
    case 'barrido':
      return contarBarrido(hecho);
    case 'acaba':
      return negativas === 0
        ? 'El programa acaba y nadie ha avisado de nada.'
        : `El programa acaba. La tabla se ha negado ${cantidad(negativas, 'vez', 'veces')}.`;
  }
}

function contarFugas({ directas, indirectas }: Extract<Aviso, { por: 'fugas' }>): string {
  const sueltas =
    directas.length === 0
      ? ''
      : directas.length === 1
        ? `Al bloque ${enumerar(directas)} no apunta ningún otro: es una fuga directa.`
        : `A los bloques ${enumerar(directas)} no apunta ningún otro: son fugas directas.`;
  const enlazadas =
    indirectas.length === 0
      ? ''
      : `${directas.length === 0 ? 'A' : 'Y a'} ${indirectas.length === 1 ? 'uno' : numero(indirectas.length)} solo ${indirectas.length === 1 ? 'le' : 'les'} apuntan bloques que también se han perdido (${enumerar(indirectas)}): ${indirectas.length === 1 ? 'es una fuga indirecta' : 'son fugas indirectas'}.`;
  return juntar('Al acabar, LeakSanitizer sigue los punteros desde las variables.', sueltas, enlazadas);
}

function contarAviso(aviso: Aviso, clase: Clase): string {
  switch (aviso.por) {
    case 'zona-roja':
      return `Antes de tocar \`${hexadecimal(aviso.direccion)}\` mira su sombra, en \`${hexadecimal(direccionDeSombra(aviso.direccion))}\`: es zona roja (\`${enHexadecimal(aviso.sombra)}\`). Para el programa y lo llama \`heap-buffer-overflow\`.`;
    case 'liberada':
      return `Antes de tocar \`${hexadecimal(aviso.direccion)}\` mira su sombra, en \`${hexadecimal(direccionDeSombra(aviso.direccion))}\`: es memoria liberada (\`${enHexadecimal(LIBERADA)}\`). Para el programa y lo llama \`heap-use-after-free\`.`;
    case 'doble-liberacion':
      return 'Ese sitio ya está en cuarentena. Para el programa con el aviso de doble liberación.';
    case 'libera-lo-que-no-es':
      return 'Ahí no hay ningún bloque que liberar. Para el programa y dice que esa dirección no salió de `malloc`.';
    case 'fugas':
      return contarFugas(aviso);
    case 'sin-valor':
      return `${aviso.bytes.length === 1 ? `El byte ${numero(aviso.bytes[0] ?? 0)} no tiene` : `${cantidad(aviso.bytes.length, 'byte', 'bytes')} no tienen`} ningún valor, y de ${aviso.bytes.length === 1 ? 'él' : 'ellos'} depende la decisión. Para el programa y lo llama \`use-of-uninitialized-value\`.`;
    case 'limites':
      return `El procesador compara el byte ${numero(aviso.desde)} con los límites que lleva el puntero, ve que cae fuera y no hace el acceso.${aviso.bytes === BYTES_DE_UNA_CAPACIDAD ? ' Aquí un puntero mide 16 bytes.' : ''} El programa se para con una excepción.`;
    case 'sin-etiqueta':
      return 'La capacidad no tiene etiqueta, y el procesador no deja usarla. El programa se para con una excepción.';
    case 'no-existe':
      return `Esa dirección no existe, y el sistema operativo se lo hace saber al programa. ${NOMBRES[clase]} recoge la señal, dice en qué línea ha sido y lo llama \`SEGV\`.`;
  }
}

const NEGATIVAS: Readonly<Record<Extract<Final, { clase: 'niega' }>['porque'], string>> = {
  caducado:
    'La generación del handle no es la del hueco: está caducado. La tabla no hace nada, lo dice, y el programa sigue.',
  nulo: 'No hay handle que mirar. La tabla no hace nada y el programa sigue.',
  'no-cabe-en-la-casilla': `Las casillas de esta tabla miden ${CASILLA} bytes, y no cabe.`,
  'sin-huecos': 'No queda ningún hueco que entregar.',
};

/** Cómo ha acabado la instrucción, si ha acabado mal. */
export function contarFinal(final: Final, clase: Clase): string {
  switch (final.clase) {
    case 'sigue':
      return '';
    case 'niega':
      return NEGATIVAS[final.porque];
    case 'avisa':
      return contarAviso(final.aviso, clase);
    case 'muere':
      return 'Esa dirección no existe. Nadie lo comprueba, y el sistema operativo mata el programa.';
  }
}

/** La cuenta de la dirección de sombra, con sus números. */
export const cuentaDeSombra = (direccion: number): string =>
  `(${hexadecimal(direccion)} >> 3) + ${hexadecimal(DESPLAZAMIENTO)} = ${hexadecimal(direccionDeSombra(direccion))}`;
