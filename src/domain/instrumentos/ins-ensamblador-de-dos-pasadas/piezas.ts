/** Lo que se puede señalar: el texto, la tabla de símbolos, los números que salen y la memoria. */
import { desensamblar } from '#dominio/instrumentos/ins-cpu-minima/maquina.ts';
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { leerLinea } from './ensamblador.ts';
import type { Estado } from './motor.ts';

const suelta = (
  pieza: Omit<PiezaViva, 'padre' | 'partes' | 'relaciones'> & Partial<PiezaViva>,
): PiezaViva => ({ padre: null, partes: [], relaciones: [], ...pieza });

const nombreQueUsa = (texto: string): string | null => leerLinea(texto)?.nombre ?? null;

function examinarLinea({ lineas, tabla, traducidas }: Estado, lugar: number): PiezaViva | null {
  const texto = lineas[lugar];
  if (texto === undefined) return null;
  const linea = leerLinea(texto);
  const usa = tabla.find(({ nombre }) => nombre === linea?.nombre);
  const relaciones: RelacionViva[] = [];
  if (usa !== undefined)
    relaciones.push({
      tipo: 'necesita',
      hacia: `tabla/${usa.nombre}`,
      explicacion: 'De la tabla sale la celda que hay que poner en el número.',
    });
  if (traducidas[lugar] !== undefined)
    relaciones.push({
      tipo: 'transforma',
      hacia: `salida/numero-${lugar}`,
      explicacion: 'Una línea da un número, y solo uno.',
    });
  return suelta({
    id: `texto/linea-${lugar}`,
    padre: 'texto',
    nombre: `Línea ${lugar}`,
    valor: texto === '' ? 'vacía' : `\`${texto}\``,
    explicacion:
      linea === null
        ? 'No tiene la forma de ninguna orden de esta máquina.'
        : typeof linea.que === 'number'
          ? 'Es un número que se guarda tal cual.'
          : linea.nombre === null
            ? 'Es una orden que no necesita ninguna celda.'
            : `Es una orden sobre la celda que se llama «${linea.nombre}», esté donde esté.`,
    relaciones,
  });
}

function examinarSimbolo({ tabla, lineas, traducidas }: Estado, cual: string): PiezaViva | null {
  const simbolo = tabla.find(({ nombre }) => nombre === cual);
  if (simbolo === undefined) return null;
  const usos = lineas.flatMap((texto, lugar) => (nombreQueUsa(texto) === cual ? [lugar] : []));
  const veces = usos.length;
  return suelta({
    id: `tabla/${cual}`,
    padre: 'tabla',
    nombre: `Etiqueta «${cual}»`,
    valor: `celda ${simbolo.celda}`,
    explicacion: `Es la etiqueta de la línea ${simbolo.celda}. ${veces === 0 ? 'Nadie la usa.' : veces === 1 ? 'La usa una orden.' : `La usan ${veces} órdenes, y si cambiara de sitio habría que cambiar las ${veces}.`}`,
    relaciones: [
      {
        tipo: 'describe',
        hacia: `texto/linea-${simbolo.celda}`,
        explicacion: 'Dice en qué celda va a quedar esa línea.',
      },
      ...usos
        .filter((lugar) => traducidas[lugar] !== undefined)
        .map((lugar): RelacionViva => ({
          tipo: 'alimenta',
          hacia: `salida/numero-${lugar}`,
          explicacion: 'Su celda va dentro de ese número.',
        })),
    ],
  });
}

function examinarNumero({ traducidas, cargadas, base }: Estado, lugar: number): PiezaViva | null {
  const traducida = traducidas[lugar];
  if (traducida === undefined) return null;
  const { numero, marca } = traducida;
  return suelta({
    id: `salida/numero-${lugar}`,
    padre: 'salida',
    nombre: `Número ${lugar}`,
    valor: marca ? `${numero}, con marca` : String(numero),
    explicacion: marca
      ? 'Sus cuatro cifras bajas son una dirección contada desde el principio del programa. Si el programa se mueve, hay que cambiarlo.'
      : 'No lleva ninguna dirección. Vale lo mismo en cualquier sitio de la memoria.',
    relaciones:
      cargadas[lugar] === undefined
        ? []
        : [
            {
              tipo: 'transforma',
              hacia: `memoria/celda-${(base ?? 0) + lugar}`,
              explicacion: marca ? 'El cargador le ha sumado la base.' : 'El cargador lo ha copiado.',
            },
          ],
  });
}

function examinarCelda({ cargadas, base }: Estado, celda: number): PiezaViva | null {
  const numero = cargadas[celda - (base ?? 0)];
  if (numero === undefined) return null;
  return suelta({
    id: `memoria/celda-${celda}`,
    padre: 'memoria',
    nombre: `Celda ${celda}`,
    valor: String(numero),
    explicacion: `Si el contador llegara aquí, leería «${desensamblar(numero)}».`,
    termino: 'direccion',
  });
}

/** Cómo está una pieza, o `null` si no existe. */
export function examinar(estado: Estado, id: string): PiezaViva | null {
  const { lineas, tabla, traducidas, cargadas, base } = estado;
  const [grupo = '', parte = ''] = id.split('/');
  const lugar = /^(?:linea|numero|celda)-(\d+)$/u.exec(parte)?.[1];
  if (parte !== '') {
    if (grupo === 'tabla') return examinarSimbolo(estado, parte);
    if (lugar === undefined || parte !== `${parte.split('-')[0] ?? ''}-${Number(lugar)}`) return null;
    if (id.startsWith('texto/linea-')) return examinarLinea(estado, Number(lugar));
    if (id.startsWith('salida/numero-')) return examinarNumero(estado, Number(lugar));
    return id.startsWith('memoria/celda-') && base !== null ? examinarCelda(estado, Number(lugar)) : null;
  }
  switch (id) {
    case 'texto':
      return suelta({
        id,
        nombre: 'El programa, en texto',
        valor: `${lineas.length} líneas`,
        explicacion: 'Una línea por celda. Donde había direcciones hay nombres.',
        termino: 'ensamblador',
        partes: lineas.map((_, linea) => `texto/linea-${linea}` as const),
        relaciones: [
          { tipo: 'transforma', hacia: 'salida', explicacion: 'Es lo que hace la segunda pasada.' },
        ],
      });
    case 'tabla':
      return suelta({
        id,
        nombre: 'La tabla de símbolos',
        ingles: 'symbol table',
        valor: `${tabla.length} nombres`,
        explicacion:
          'Qué celda es cada nombre. La llena la primera pasada, y en la memoria de la máquina no queda ni rastro de ella.',
        partes: tabla.map(({ nombre }) => `tabla/${nombre}` as const),
        relaciones: [
          {
            tipo: 'alimenta',
            hacia: 'salida',
            explicacion: 'Le da a la segunda pasada la celda de cada nombre.',
          },
        ],
      });
    case 'salida':
      return suelta({
        id,
        nombre: 'Los números que salen',
        valor: `${traducidas.length} de ${lineas.length}`,
        explicacion:
          'El programa traducido, contando las direcciones desde 0. Los que llevan una dirección van marcados.',
        partes: traducidas.map((_, numero) => `salida/numero-${numero}` as const),
      });
    case 'memoria':
      return base === null
        ? null
        : suelta({
            id,
            nombre: 'La memoria',
            valor: `desde la celda ${base}`,
            explicacion: `El cargador pone el primer número en la celda ${base} y les suma ${base} a los que llevan marca.`,
            termino: 'memoria',
            partes: cargadas.map((_, numero) => `memoria/celda-${base + numero}` as const),
          });
    default:
      return null;
  }
}
