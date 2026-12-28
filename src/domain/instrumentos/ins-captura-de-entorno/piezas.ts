/** Las piezas: la línea en la que va, los marcos de la pila con sus ranuras, los enlaces y lo que se ha escrito. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { mostrarValor } from '#dominio/lenguaje-l/index.ts';
import type { ProgramaPreparado, Valor } from '#dominio/lenguaje-l/index.ts';
import { enUso, filasDe, programaDe, quienEs } from './ejecucion.ts';
import type { Estado, Fila } from './ejecucion.ts';
import { deEnlace, decir, enCodigo, nombrar } from './textos.ts';

export const idDeRanura = (ranura: number): IdPieza => `ranura-${ranura}`;
export const idDeMarco = (marco: number): IdPieza => `marco-${marco + 1}`;
export const idDeEnlace = (enlace: number): IdPieza => `enlace-${deEnlace(enlace)}`;

const PRIMERAS = ['linea', 'pila', 'enlaces', 'escrito'] as const;
export const piezas = (): readonly IdPieza[] => PRIMERAS;

/** Las ranuras de un marco que el lector puede señalar. La de la función es el propio marco. */
const suyasDe = (estado: Estado, marco: number): readonly Fila[] =>
  filasDe(estado).filter((fila) => fila.marco === marco && fila.clase !== 'funcion');
const marcosDe = ({ ejecucion }: Estado): readonly IdPieza[] =>
  ejecucion.nucleo.marcos.map((_, marco) => idDeMarco(marco));
const enlacesDe = ({ ejecucion }: Estado): readonly IdPieza[] =>
  ejecucion.nucleo.celdas.map((_, enlace) => idDeEnlace(enlace));

export const todasLasPiezas = (estado: Estado): readonly IdPieza[] => [
  ...PRIMERAS,
  ...marcosDe(estado),
  ...filasDe(estado).flatMap(({ clase, ranura }) => (clase === 'funcion' ? [] : [idDeRanura(ranura)])),
  ...enlacesDe(estado),
];

/** Los enlaces de una función, o de las que hay dentro de una estructura. */
export function enlacesEn(valor: Valor): readonly number[] {
  if (typeof valor !== 'object' || valor === null) return [];
  if (valor.clase === 'clausura') return valor.celdas;
  return valor.clase === 'estructura' ? [...new Set(valor.campos.flatMap(enlacesEn))] : [];
}

const conSusEnlaces = (enlaces: readonly number[]): string =>
  enlaces.length === 0
    ? ''
    : `, con ${enlaces.length === 1 ? 'el enlace' : 'los enlaces'} ${enlaces.map(deEnlace).join(' y ')}`;

function valorDe(preparado: ProgramaPreparado, valor: Valor): string {
  if (typeof valor !== 'object' || valor === null) return enCodigo(mostrarValor(valor));
  return `${decir(preparado, valor)}${conSusEnlaces(enlacesEn(valor))}`;
}

const relacionesDe = (enlaces: readonly number[]): PiezaViva['relaciones'] =>
  enlaces.map((enlace) => ({
    tipo: 'necesita',
    hacia: idDeEnlace(enlace),
    explicacion: 'Por ahí encuentra la variable de fuera.',
  }));

function deRanura(estado: Estado, { clase, nombre, ranura, marco, valor }: Fila): PiezaViva {
  const { celdas } = estado.ejecucion.nucleo;
  const mirada = celdas.findIndex((celda) => celda.clase === 'abierta' && celda.lugar === ranura);
  return {
    id: idDeRanura(ranura),
    padre: idDeMarco(marco),
    nombre:
      clase === 'variable'
        ? `La variable ${enCodigo(nombre)}, en la ranura ${ranura}`
        : `Un valor sin nombre, en la ranura ${ranura}`,
    valor: valorDe(programaDe(estado), valor),
    explicacion:
      mirada === -1
        ? 'Desaparece cuando acabe el bloque en el que está.'
        : `La mira el enlace ${deEnlace(mirada)}. Cuando acabe el bloque en el que está, su valor se copiará en él.`,
    partes: [],
    relaciones: relacionesDe(enlacesEn(valor)),
  };
}

function deMarco(estado: Estado, marco: number): PiezaViva | null {
  const { marcos } = estado.ejecucion.nucleo;
  const suyo = marcos[marco];
  if (suyo === undefined) return null;
  const quien = nombrar(quienEs(programaDe(estado), suyo.funcion));
  const espera = marco < marcos.length - 1;
  return {
    id: idDeMarco(marco),
    padre: 'pila',
    nombre: `El marco ${marco + 1}`,
    valor: `${quien}${conSusEnlaces(suyo.capturas)}`,
    explicacion: espera
      ? 'Espera a que vuelva la función a la que ha llamado.'
      : 'Es la función que se está ejecutando. Cuando vuelva, su marco se quitará de la pila. De sus variables solo quedará lo que se haya copiado en un enlace.',
    partes: suyasDe(estado, marco).map(({ ranura }) => idDeRanura(ranura)),
    relaciones: relacionesDe([...new Set(suyo.capturas)]),
  };
}

function deEnlaces(estado: Estado, enlace: number): PiezaViva | null {
  const { celdas, pila } = estado.ejecucion.nucleo;
  const celda = celdas[enlace];
  if (celda === undefined) return null;
  const preparado = programaDe(estado);
  const abierta = celda.clase === 'abierta';
  const dentro = abierta ? (pila[celda.lugar] ?? null) : celda.valor;
  return {
    id: idDeEnlace(enlace),
    padre: 'enlaces',
    nombre: `El enlace ${deEnlace(enlace)}, de ${enCodigo(estado.nombres[enlace] ?? '')}`,
    valor: abierta
      ? `abierto, mira la ranura ${celda.lugar}, donde hay ${decir(preparado, dentro)}`
      : `cerrado, con ${decir(preparado, dentro)} dentro`,
    explicacion: !enUso(estado).has(enlace)
      ? 'Ninguna función de las que quedan lo lleva. El recolector se lo puede llevar.'
      : abierta
        ? 'La variable sigue en su sitio de la pila. Quien la busca por aquí llega a ella.'
        : 'La variable ya no está en la pila. Desde ahora vive aquí, y es la misma para todas las que llevan este enlace.',
    partes: [],
    relaciones: abierta
      ? [
          {
            tipo: 'apunta',
            hacia: idDeRanura(celda.lugar),
            explicacion: 'Ahí está la variable, mientras dure su bloque.',
          },
        ]
      : relacionesDe(enlacesEn(celda.valor).filter((otro) => otro !== enlace)),
  };
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { nucleo } = estado.ejecucion;
  const suelta = { id, padre: null, relaciones: [], partes: [] };
  if (id === 'linea') {
    const { linea } = estado;
    const texto = programaDe(estado).comprobado.texto.split('\n')[(linea ?? 0) - 1]?.trim() ?? '';
    return {
      ...suelta,
      nombre: 'La línea en la que va',
      valor: linea === null ? 'va a empezar `principal`' : `${linea}: ${enCodigo(texto)}`,
      explicacion: 'Es la del último paso.',
    };
  }
  if (id === 'pila') {
    const { length: cuantos } = nucleo.marcos;
    return {
      ...suelta,
      nombre: 'La pila',
      valor: cuantos === 0 ? 'vacía' : `${cuantos} ${cuantos === 1 ? 'marco' : 'marcos'}`,
      explicacion: 'Un marco por cada función que ha empezado y no ha acabado, y dentro, sus variables.',
      partes: marcosDe(estado),
    };
  }
  if (id === 'enlaces') {
    const { celdas } = nucleo;
    const abiertos = celdas.filter(({ clase }) => clase === 'abierta').length;
    return {
      ...suelta,
      nombre: 'Los enlaces',
      valor: celdas.length === 0 ? 'ninguno' : `${abiertos} abiertos y ${celdas.length - abiertos} cerrados`,
      explicacion: 'Hay uno por cada variable que ha capturado alguna función. No están en la pila.',
      partes: enlacesDe(estado),
    };
  }
  if (id === 'escrito')
    return {
      ...suelta,
      nombre: 'Lo que ha escrito',
      valor: nucleo.salida.length === 0 ? 'nada' : nucleo.salida.map(enCodigo).join(', '),
      explicacion: 'Lo que ha salido por `escribe`, en orden.',
    };
  const [clase = '', numero = ''] = id.split('-');
  if (!/^\d+$/u.test(numero)) return null;
  if (clase === 'marco') return deMarco(estado, Number(numero) - 1);
  if (clase === 'enlace') return deEnlaces(estado, Number(numero) - 1);
  const fila = filasDe(estado).find(
    (una) => una.clase !== 'funcion' && clase === 'ranura' && una.ranura === Number(numero),
  );
  return fila === undefined ? null : deRanura(estado, fila);
}
