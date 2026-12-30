/**
 * Los archivos compilados y sus secciones, que son lo que recoge el guion.
 *
 * Una sección conserva su identificador toda la historia y cambia de padre: del archivo pasa a la memoria en la que
 * la coloca el enlazador. Por eso se la puede seguir de un sitio a otro.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { deLaFlash, deLaSram, enOtroSitio, sitioDe } from './colocadas.ts';
import type { ConId } from './colocadas.ts';
import type { SeccionDeEntrada } from './enlace.ts';
import type { Estado } from './estado.ts';
import { PROGRAMAS } from './programas.ts';
import { bytes, comoId, enHexadecimal, medida } from './rotulos.ts';

/** Dónde está una sección: en su archivo, en la memoria, o en ninguna parte del programa. */
export type Donde =
  | { readonly en: 'archivo' | 'descarte' | 'olvido' }
  | { readonly en: 'memoria'; readonly seccion: ConId; readonly direccion: number };

export interface Trozo {
  readonly id: IdPieza;
  readonly archivo: IdPieza;
  readonly entrada: SeccionDeEntrada;
  readonly donde: Donde;
}

const CON_CORRIENTE: ReadonlySet<Estado['fase']['tipo']> = new Set([
  'grabado',
  'leida',
  'copiada',
  'borrada',
  'en-marcha',
  'perdido',
]);

/** Desde que se graba la flash, los archivos se quedan en el ordenador y en el chip solo hay memoria. */
export const estaEncendido = ({ fase }: Estado): boolean => CON_CORRIENTE.has(fase.tipo);

const idDeObjeto = (archivo: string): IdPieza => `objeto/${comoId(archivo)}`;

/** Lo que el enlazador ha hecho con las secciones que no están en ninguna memoria. */
function sinSitio({ enlace, fase }: Estado, { archivo, nombre }: SeccionDeEntrada): Donde {
  if (enlace === null || fase.tipo === 'escrito' || fase.tipo === 'colocando') return { en: 'archivo' };
  const nadieLaRecoge = enlace.quejas.some(
    (queja) => queja.clase === 'sin-recoger' && queja.archivo === archivo && queja.seccion === nombre,
  );
  if (nadieLaRecoge) return { en: 'olvido' };
  // Si se ha parado a medias no ha dicho nada de lo que faltaba.
  const haAcabado = enlace.quejas.every(({ clase }) => AL_ACABAR.has(clase));
  return { en: haAcabado ? 'descarte' : 'archivo' };
}

const AL_ACABAR: ReadonlySet<string> = new Set(['no-cabe', 'se-pisan', 'sin-recoger', 'sin-definir']);

/** Un estado puede venir de un enlace guardado, así que la sección se reconoce por su nombre y no por ser la misma. */
const esLaMisma = (una: SeccionDeEntrada, otra: SeccionDeEntrada): boolean =>
  una.archivo === otra.archivo && una.nombre === otra.nombre;

/** Las secciones de los archivos que existen todavía. Encendido el chip, solo las que se han grabado. */
export function trozosDe(estado: Estado): readonly Trozo[] {
  const enMemoria = [...deLaFlash(estado), ...deLaSram(estado), ...enOtroSitio(estado)];
  const encendido = estaEncendido(estado);
  return PROGRAMAS[estado.configuracion.programa].entradas.flatMap((entrada): readonly Trozo[] => {
    const seccion = enMemoria.find((una) =>
      una.seccion.entradas.some((suya) => esLaMisma(suya.entrada, entrada)),
    );
    if (encendido && seccion?.id.startsWith('flash/') !== true) return [];
    const vma = seccion?.seccion.entradas.find((suya) => esLaMisma(suya.entrada, entrada))?.vma;
    const donde: Donde =
      seccion === undefined || vma === undefined
        ? sinSitio(estado, entrada)
        : { en: 'memoria', seccion, direccion: vma - seccion.seccion.vma + sitioDe(seccion) };
    const archivo = idDeObjeto(entrada.archivo);
    return [{ id: `trozo/${comoId(entrada.archivo)}/${comoId(entrada.nombre)}`, archivo, entrada, donde }];
  });
}

/** Los trozos que hay en una sección ya colocada, por su dirección. */
export const trozosEn = (trozos: readonly Trozo[], id: IdPieza): readonly Trozo[] =>
  trozos
    .flatMap((trozo) =>
      trozo.donde.en === 'memoria' && trozo.donde.seccion.id === id
        ? [{ trozo, direccion: trozo.donde.direccion }]
        : [],
    )
    .toSorted((uno, otro) => uno.direccion - otro.direccion)
    .map(({ trozo }) => trozo);

/** Los archivos, con lo que todavía tienen. */
export function objetosDe(
  estado: Estado,
  trozos: readonly Trozo[],
): readonly { readonly id: IdPieza; readonly archivo: string; readonly quedan: readonly Trozo[] }[] {
  if (estaEncendido(estado)) return [];
  const archivos = [...new Set(trozos.map(({ entrada }) => entrada.archivo))];
  return archivos.map((archivo) => ({
    id: idDeObjeto(archivo),
    archivo,
    quedan: trozos.filter(({ entrada, donde }) => entrada.archivo === archivo && donde.en !== 'memoria'),
  }));
}

const COMO_ESTA: Readonly<Record<Exclude<Donde['en'], 'memoria'>, string>> = {
  archivo: 'sin colocar',
  descarte: 'descartada',
  olvido: 'y nadie la recoge',
};

function queLleva({ nombre, simbolos }: SeccionDeEntrada): string {
  if (nombre.startsWith('.ARM.exidx')) {
    return 'Una tabla para deshacer la pila cuando salta una excepción. Este programa no la usa.';
  }
  const nombres = simbolos.map((simbolo) => `\`${simbolo.nombre}\``);
  const ultimo = nombres.at(-1);
  if (ultimo === undefined) return 'El archivo no le pone nombre a nada de lo que hay dentro.';
  const demas = nombres.slice(0, -1);
  return `Aquí está${demas.length > 0 ? 'n' : ''} ${demas.length > 0 ? `${demas.join(', ')} y ` : ''}${ultimo}.`;
}

export const trozoVivo = ({ id, archivo, entrada, donde }: Trozo): PiezaViva => ({
  id,
  padre: donde.en === 'memoria' ? donde.seccion.id : archivo,
  nombre: `\`${entrada.nombre}\` de \`${entrada.archivo}\``,
  valor:
    donde.en === 'memoria'
      ? `${bytes(entrada.tamano)} en ${enHexadecimal(donde.direccion)}`
      : `${bytes(entrada.tamano)}, ${COMO_ESTA[donde.en]}`,
  explicacion: `${queLleva(entrada)}${entrada.conBytes ? '' : ' En el archivo solo está escrito cuánto mide.'}`,
  cifras: [medida('Empieza en un múltiplo de', `${entrada.alineacion}`)],
  partes: [],
  relaciones: [],
});

export function objetosVivos(estado: Estado, trozos: readonly Trozo[]): readonly PiezaViva[] {
  return objetosDe(estado, trozos).map(({ id, archivo, quedan }) => {
    const pendientes = quedan.filter(({ donde }) => donde.en !== 'descarte').length;
    return {
      id,
      padre: null,
      nombre: `Archivo \`${archivo}\``,
      ingles: 'object file',
      valor: pendientes === 0 ? 'todo colocado' : `${pendientes} por colocar`,
      explicacion:
        'Lo que sale de compilar un archivo. Sus secciones no tienen dirección hasta que las coloca el enlazador.',
      partes: quedan.map((trozo) => trozo.id),
      relaciones: [],
    };
  });
}
