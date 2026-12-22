/**
 * Lo que escribe el compilador cuando una función genérica se usa con varios tipos.
 *
 * Los tres compilan las mismas llamadas, una por paso. C++ y Rust escriben una copia de la función la
 * primera vez que ven un tipo; Java tiene un solo método y rodea cada llamada de conversiones. Al final se
 * enlazan los archivos, y ahí se ve qué pasa con las copias repetidas.
 */
import type { Motor, Transicion } from '../../nucleo/motor.ts';
import { cajasPorLlamada, LLAMADAS_DE_JAVA } from './copias.ts';
import { describir } from './describir.ts';
import { copiasDe, copiasEnlazadas, quedanUsos, simbolosDe, sumarBytes, usosCompilados } from './estado.ts';
import type { Estado } from './estado.ts';
import { narrar } from './narrar.ts';
import { nombreDe } from './nombres.ts';
import { copiaQueUsa, examinar, piezas } from './piezas.ts';
import type { Accion, Resultado, Suceso } from './sucesos.ts';
import type { Compilador, Configuracion, Tipo, Uso } from './tipos.ts';

const MAXIMO_DE_USOS = 24;
const MAXIMO_DE_ARCHIVOS = 12;

const esArchivo = (archivo: number): boolean =>
  Number.isInteger(archivo) && archivo >= 1 && archivo <= MAXIMO_DE_ARCHIVOS;

function iniciar({ compiladores, usos }: Configuracion): Estado {
  const [primero, ...resto] = compiladores;
  return {
    configuracion: {
      compiladores: [primero, ...resto.filter((uno, cual) => uno !== primero && resto.indexOf(uno) === cual)],
      usos: usos.filter(({ archivo }) => esArchivo(archivo)).slice(0, MAXIMO_DE_USOS),
    },
    compilados: 0,
    enlazado: false,
  };
}

function resultadoDe(antes: Estado, despues: Estado, compilador: Compilador, { tipo }: Uso): Resultado {
  const base = { compilador, en: nombreDe(compilador) };
  const numero = despues.compilados;
  if (compilador === 'java') {
    return {
      ...base,
      hace: 'convierte',
      clase: LLAMADAS_DE_JAVA[tipo].clase,
      cajas: cajasPorLlamada(tipo),
      piezas: [`java/uso-${numero}`, 'java/cuentas'],
    };
  }
  const nueva = copiasDe(despues, compilador).length > copiasDe(antes, compilador).length;
  const usada = copiaQueUsa(despues, compilador, numero);
  const simbolo = usada?.copia.simbolo ?? '';
  const piezasQueCambian = [`${compilador}/uso-${numero}`, `${compilador}/cuentas`];
  return nueva && usada !== null
    ? { ...base, hace: 'copia', simbolo, bytes: usada.copia.bytes, piezas: [usada.id, ...piezasQueCambian] }
    : { ...base, hace: 'reutiliza', simbolo, piezas: piezasQueCambian };
}

function compilar(estado: Estado): Transicion<Estado, Suceso> {
  const uso = estado.configuracion.usos[estado.compilados];
  if (uso === undefined) return enlazar(estado);
  const despues = { ...estado, compilados: estado.compilados + 1 };
  return {
    estado: despues,
    sucesos: [
      {
        tipo: 'compila',
        archivo: uso.archivo,
        con: uso.tipo,
        resultados: estado.configuracion.compiladores.map((compilador) =>
          resultadoDe(estado, despues, compilador, uso),
        ),
      },
    ],
  };
}

function enlazar(estado: Estado): Transicion<Estado, Suceso> {
  if (estado.enlazado) return { estado, sucesos: [{ tipo: 'acabado' }] };
  if (quedanUsos(estado)) {
    const cuantos = estado.configuracion.usos.length - estado.compilados;
    return { estado, sucesos: [{ tipo: 'faltan-usos', cuantos }] };
  }
  const despues = { ...estado, enlazado: true };
  return {
    estado: despues,
    sucesos: [
      {
        tipo: 'enlaza',
        programas: estado.configuracion.compiladores.map((compilador) => {
          const habia = copiasDe(estado, compilador);
          const quedan = copiasEnlazadas(despues, compilador);
          return {
            compilador,
            en: nombreDe(compilador),
            piezas: compilador === 'java' ? [] : [`${compilador}/programa`],
            habia: habia.length,
            quedan: quedan.length,
            bytesTirados: sumarBytes(habia) - sumarBytes(quedan),
          };
        }),
      },
    ],
  };
}

function usar(estado: Estado, archivo: number, con: Tipo): Transicion<Estado, Suceso> {
  const { configuracion } = estado;
  if (!esArchivo(archivo)) return { estado, sucesos: [{ tipo: 'no-se-puede', archivo }] };
  if (configuracion.usos.length >= MAXIMO_DE_USOS) {
    return { estado, sucesos: [{ tipo: 'lleno', maximo: MAXIMO_DE_USOS }] };
  }
  return {
    estado: {
      ...estado,
      configuracion: { ...configuracion, usos: [...configuracion.usos, { archivo, tipo: con }] },
      enlazado: false,
    },
    sucesos: [{ tipo: 'escribe', archivo, con, desenlaza: estado.enlazado }],
  };
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  switch (accion.tipo) {
    case 'paso':
      return compilar(estado);
    case 'enlazar':
      return enlazar(estado);
    case 'usar':
      return usar(estado, accion.archivo, accion.con);
  }
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'lab06/una-copia-por-tipo',
  iniciar,
  reducir,
  siguiente: (estado) => {
    if (quedanUsos(estado)) return { tipo: 'paso' };
    return estado.enlazado ? null : { tipo: 'enlazar' };
  },
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'solo hay programa cuando se han compilado todas las llamadas',
      seCumple: (estado) => !estado.enlazado || estado.compilados === estado.configuracion.usos.length,
    },
    {
      nombre: 'cada llamada de C++ y de Rust tiene una copia escrita para su tipo',
      seCumple: (estado) =>
        estado.configuracion.compiladores.every(
          (compilador) =>
            compilador === 'java' ||
            usosCompilados(estado).every(
              ({ tipo }, posicion) => copiaQueUsa(estado, compilador, posicion + 1)?.tipo === tipo,
            ),
        ),
    },
    {
      nombre: 'en el programa no hay dos funciones con el mismo símbolo',
      seCumple: (estado) =>
        estado.configuracion.compiladores.every((compilador) => {
          const simbolos = simbolosDe(copiasEnlazadas(estado, compilador));
          return new Set(simbolos).size === simbolos.length;
        }),
    },
  ],
};
