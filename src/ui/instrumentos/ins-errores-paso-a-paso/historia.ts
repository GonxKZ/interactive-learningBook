/**
 * Dónde se comete cada error y dónde se nota. La mesa guarda lo que pasa en cada línea; aquí se busca, para una
 * línea que da un resultado malo, quién escribió esos bytes y a través de qué puntero.
 */
import { ENTORNO } from '#dominio/instrumentos/ins-errores-paso-a-paso/escenas.ts';
import { autorDe } from '#dominio/instrumentos/ins-errores-paso-a-paso/glibc.ts';
import { ejecutar } from '#dominio/instrumentos/ins-errores-paso-a-paso/maquina.ts';
import type { ClaseDeFalta, Estado, Objeto } from '#dominio/instrumentos/ins-errores-paso-a-paso/maquina.ts';
import type { Programa } from '#dominio/instrumentos/ins-errores-paso-a-paso/programa.ts';

const HISTORIAS = new WeakMap<Programa, readonly Estado[]>();

/** Todos los estados del programa. Ejecutarlo da siempre lo mismo, así que se guarda. */
export function historiaDe(programa: Programa): readonly Estado[] {
  const hecha = HISTORIAS.get(programa);
  if (hecha !== undefined) return hecha;
  const estados = ejecutar(programa, ENTORNO);
  HISTORIAS.set(programa, estados);
  return estados;
}

/** El objeto que manejaba el puntero que se usó en esa línea, o `null` si no se usó ninguno. */
export function usadoEn(programa: Programa, linea: number): Objeto | null {
  const instruccion = programa[linea - 1];
  const antes = historiaDe(programa)[linea - 1];
  if (instruccion === undefined || antes === undefined || instruccion.clase === 'pedir') return null;
  const nombre =
    instruccion.clase === 'copiar'
      ? instruccion.en
      : instruccion.clase === 'apuntar'
        ? instruccion.a
        : instruccion.que;
  const puntero = antes.punteros.get(nombre);
  return puntero === undefined ? null : (antes.objetos[puntero.objeto] ?? null);
}

/**
 * Qué es un byte para quien lo tiene ahora. `resto` es lo que dejó un dueño anterior, y `ajeno`, lo que ha
 * escrito el programa donde no debía: en el sitio de otro, en una cabecera o en un bloque que ya no era suyo.
 */
export type Autoria = 'nadie' | 'glibc' | 'suyo' | 'resto' | 'ajeno';

/** Los objetos vivos que tienen ese byte. En un programa sin errores, uno como mucho. */
export const duenosDe = ({ objetos }: Pick<Estado, 'objetos'>, en: number): readonly Objeto[] =>
  objetos.filter((uno) => uno.muere === null && en >= uno.en && en < uno.en + uno.bytes);

export function autoriaDe(programa: Programa, estado: Estado, en: number): Autoria {
  const autor = autorDe(estado.monton, en);
  if (autor === null) return 'nadie';
  if (autor === 'glibc') return 'glibc';
  const quien = usadoEn(programa, autor);
  if (quien === null) return 'ajeno';
  const suyo = en >= quien.en && en < quien.en + quien.bytes;
  const aTiempo = quien.muere === null || autor < quien.muere;
  if (!suyo || !aTiempo) return 'ajeno';
  const duenos = duenosDe(estado, en);
  // Alguien lo tenía ya cuando otro lo escribió: los dos creen que es suyo.
  if (duenos.some(({ id, nace }) => id !== quien.id && autor > nace)) return 'ajeno';
  return duenos.some(({ id }) => id === quien.id) ? 'suyo' : 'resto';
}

const conGarantias = ({ faltas }: Estado): boolean =>
  faltas.every(({ clase }) => clase === 'lee-sin-escribir');

/** Una línea en la que se nota un error y la línea que lo cometió. */
export interface Distancia {
  readonly causa: number;
  readonly sintoma: number;
}

/** De dónde salen los bytes malos que se leen en una línea: la última que se equivocó antes de escribirlos. */
function causaDeLoLeido(programa: Programa, estado: Estado): number | null {
  const objeto = usadoEn(programa, estado.paso);
  if (estado.salida === null || objeto === null || objeto.muere !== null) return null;
  const historia = historiaDe(programa);
  for (let byte = 0; byte < Math.min(estado.salida.length, objeto.bytes); byte++) {
    if (autoriaDe(programa, estado, objeto.en + byte) !== 'ajeno') continue;
    const autor = autorDe(estado.monton, objeto.en + byte);
    if (typeof autor !== 'number') continue;
    const causa = historia.slice(0, autor + 1).findLast((uno) => !conGarantias(uno));
    if (causa !== undefined) return causa.paso;
  }
  return null;
}

/** El primer error que se ha notado ya, o `null`. */
export function distanciaDe(programa: Programa, hechas: number): Distancia | null {
  const hasta = historiaDe(programa).slice(0, hechas + 1);
  for (const estado of hasta) {
    const parado = estado.fin !== null && estado.fin.clase !== 'fuera-del-modelo';
    const causa = parado
      ? (hasta.find((uno) => !conGarantias(uno))?.paso ?? null)
      : causaDeLoLeido(programa, estado);
    if (causa !== null) return { causa, sintoma: estado.paso };
  }
  return null;
}

/** La primera línea que rompió las reglas, si ya se ha ejecutado. */
export const primerError = (programa: Programa, hechas: number): number | null =>
  historiaDe(programa)
    .slice(0, hechas + 1)
    .find((estado) => !conGarantias(estado))?.paso ?? null;

/* Lo que se lee. */

const enBytes = (cuantos: number): string => (cuantos === 1 ? '1 byte' : `${String(cuantos)} bytes`);

const FALTAS: Readonly<Record<ClaseDeFalta, (nombre: string, bytes: number) => string>> = {
  'escribe-fuera': (nombre, bytes) => `escribe ${enBytes(bytes)} fuera de ${nombre}`,
  'lee-fuera': (nombre, bytes) => `lee ${enBytes(bytes)} fuera de ${nombre}`,
  'escribe-tarde': (nombre) => `escribe en ${nombre}, que ya había terminado`,
  'lee-tarde': (nombre) => `lee ${nombre}, que ya había terminado`,
  'libera-otra-vez': (nombre) => `libera ${nombre} por segunda vez`,
  'lee-sin-escribir': (_, bytes) => `lee ${enBytes(bytes)} que nadie ha escrito`,
  'copia-un-colgante': (nombre) => `copia la dirección de ${nombre}, que ya había terminado`,
  'usa-sin-valor': () => 'usa un puntero que no tiene valor',
};

/** Los bytes que imprime `puts`, como texto. Los que no son letras, con su número. */
export function enTexto(bytes: readonly number[]): string {
  const texto = new TextDecoder().decode(Uint8Array.from(bytes));
  return texto.replaceAll(/[\p{Cc}\uFFFD]/gu, '·');
}

/** Lo que hace una línea correcta con el sitio de otro, por un error de antes. */
function sobreOtro(programa: Programa, { ajenos, objetos, paso }: Estado): string | null {
  const [ajeno] = ajenos;
  const otro = ajeno === undefined ? undefined : objetos[ajeno.objeto];
  if (ajeno === undefined || otro === undefined) return null;
  const nombre = `\`${otro.variable}\``;
  switch (programa[paso - 1]?.clase) {
    case 'copiar':
      return `Pisa ${enBytes(ajeno.bytes)} de ${nombre}, y la línea está bien escrita.`;
    case 'pedir':
      return `El sitio que recibe es también de ${nombre}.`;
    case 'liberar':
      return `Libera un sitio que es también de ${nombre}.`;
    case 'imprimir':
    case 'apuntar':
    case undefined:
      return null;
  }
}

export interface Lectura {
  /** Lo que ha salido por la pantalla, o por qué se ha parado el programa. */
  readonly salida: string | null;
  /** Qué error es, o dónde se cometió el que se nota ahora. */
  readonly aviso: string | null;
}

export function lecturaDe(programa: Programa, estado: Estado): Lectura {
  const { fin, salida, faltas, objetos, paso } = estado;
  const parado =
    fin === null
      ? null
      : fin.clase === 'aborta'
        ? fin.mensaje
        : fin.clase === 'senal'
          ? `El programa muere: ${fin.senal}`
          : `La simulación se para: ${fin.motivo}`;
  const [falta] = faltas;
  const nombre = falta?.objeto === null || falta === undefined ? '' : (objetos[falta.objeto]?.variable ?? '');
  const notado = distanciaDe(programa, paso);
  const lejos =
    notado?.sintoma === paso && notado.causa !== paso
      ? `Se nota aquí. El error está en la línea ${String(notado.causa)}.`
      : null;
  return {
    salida: parado ?? (salida === null ? null : salida.length === 0 ? '(una línea vacía)' : enTexto(salida)),
    aviso:
      lejos ??
      (falta === undefined
        ? sobreOtro(programa, estado)
        : `Error: ${FALTAS[falta.clase](`\`${nombre}\``, falta.bytes)}.`),
  };
}
