/**
 * Motor de la mesa de traducción: cada núcleo convierte direcciones en sitios de la RAM leyendo las tablas
 * línea a línea, y recuerda lo que averigua en su TLB hasta que alguien le dice que ya no vale.
 */
import type { Invariante, Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { atenderAviso, ordenEntera, paso } from './atender.ts';
import {
  estaEsperando,
  identificadorDe,
  ordenPendiente,
  procesoLlamado,
  puedeAtender,
  recorrer,
} from './consultas.ts';
import { cambiarBit, cambiarBitDeLinea, escribirDireccion, mandar } from './lector.ts';
import { examinar, piezas } from './piezas.ts';
import { describir, describirMomento, narrar } from './textos.ts';
import type {
  AccionDeTraduccion,
  ConfiguracionDeTraduccion,
  EntradaDeTlb,
  EstadoDeTraduccion,
  Nucleo,
  SucesoDeTraduccion,
} from './tipos.ts';

export * from './tipos.ts';

export type MotorDeTraduccion = Motor<
  ConfiguracionDeTraduccion,
  EstadoDeTraduccion,
  AccionDeTraduccion,
  SucesoDeTraduccion
>;

function iniciar(configuracion: ConfiguracionDeTraduccion): EstadoDeTraduccion {
  const primero = configuracion.guion.find((orden) => 'direccion' in orden);
  return {
    configuracion,
    tablas: configuracion.tablas,
    marcos: configuracion.marcos,
    nucleos: configuracion.nucleos.map((proceso) => ({
      proceso,
      tlb1: [],
      tlb2: [],
      niveles: [],
      tarea: null,
      avisos: [],
      empezadas: 0,
    })),
    direccion: primero !== undefined && 'direccion' in primero ? primero.direccion : 0n,
    mirada: { nucleo: primero?.nucleo ?? 0, proceso: null, enUnAcceso: false },
    hechos: [],
    cuentas: {
      accesos: 0,
      aciertosEnTlb1: 0,
      aciertosEnTlb2: 0,
      aciertosDeNiveles: 0,
      recorridos: 0,
      lecturasDeTablas: 0,
      datos: 0,
      excepciones: 0,
      avisos: 0,
      ajenos: 0,
    },
    retocadas: false,
  };
}

function reducir(estado: EstadoDeTraduccion, accion: AccionDeTraduccion) {
  switch (accion.tipo) {
    case 'paso':
      return paso(estado, accion.nucleo);
    case 'orden-entera':
      return ordenEntera(estado, accion.nucleo);
    case 'atender-aviso':
      return atenderAviso(estado, accion.nucleo);
    case 'mandar':
      return mandar(estado, accion.orden);
    case 'escribir-direccion':
      return escribirDireccion(estado, accion.direccion);
    case 'cambiar-bit':
      return cambiarBit(estado, accion.bit);
    case 'cambiar-bit-de-linea':
      return cambiarBitDeLinea(estado, accion);
  }
}

const puedeSeguir = (estado: EstadoDeTraduccion, indice: number): boolean =>
  (estado.nucleos[indice]?.tarea ?? null) === null
    ? ordenPendiente(estado, indice) !== undefined
    : !estaEsperando(estado, indice);

const seguir = ({ configuracion }: EstadoDeTraduccion, nucleo: number): AccionDeTraduccion => ({
  tipo: configuracion.detalle === 'consultas' ? 'paso' : 'orden-entera',
  nucleo,
});

function alternativas(estado: EstadoDeTraduccion): readonly AccionDeTraduccion[] {
  return estado.nucleos.flatMap((nucleo, indice): readonly AccionDeTraduccion[] => [
    ...(puedeAtender(nucleo) ? [{ tipo: 'atender-aviso', nucleo: indice } as const] : []),
    ...(puedeSeguir(estado, indice) ? [seguir(estado, indice)] : []),
  ]);
}

/** Primero los avisos, después lo que esté a medias y, si no hay nada, la próxima orden del guion. */
function siguiente(estado: EstadoDeTraduccion): AccionDeTraduccion | null {
  const { nucleos, configuracion } = estado;
  const avisado = nucleos.findIndex(puedeAtender);
  if (avisado !== -1) return { tipo: 'atender-aviso', nucleo: avisado };
  const aMedias = nucleos.findIndex(({ tarea }, indice) => tarea !== null && !estaEsperando(estado, indice));
  if (aMedias !== -1) return seguir(estado, aMedias);
  const proxima = configuracion.guion.find((orden) => ordenPendiente(estado, orden.nucleo) === orden);
  return proxima === undefined ? null : seguir(estado, proxima.nucleo);
}

/** Nadie está quitando una página ni tiene avisos sin atender. */
const enCalma = ({ nucleos }: EstadoDeTraduccion): boolean =>
  nucleos.every(({ tarea, avisos }) => tarea?.tipo !== 'quitar' && avisos.length === 0);

const seAvisa = ({ configuracion, retocadas }: EstadoDeTraduccion): boolean =>
  !retocadas && (configuracion.avisar || configuracion.nucleos.length === 1);

/** ¿Dice la entrada lo mismo que diría ahora un recorrido por las tablas? */
function dicenLoMismo(estado: EstadoDeTraduccion, { proceso }: Nucleo, entrada: EntradaDeTlb): boolean {
  const suyo =
    entrada.global || !estado.configuracion.conIdentificador
      ? proceso
      : (estado.configuracion.procesos.find(
          ({ nombre }) => identificadorDe(estado, nombre) === entrada.identificador,
        )?.nombre ?? '');
  if (procesoLlamado(estado, suyo) === undefined) return false;
  const direccion = BigInt.asUintN(64, entrada.pagina << BigInt(entrada.bits));
  const { final } = recorrer(estado, suyo, direccion);
  return (
    final.clase === 'pagina' &&
    final.marco === entrada.marco &&
    JSON.stringify(final.permisos) === JSON.stringify(entrada.permisos)
  );
}

const sonDistintas = (entradas: readonly EntradaDeTlb[]): boolean =>
  new Set(entradas.map(({ pagina, bits, identificador }) => `${identificador}/${bits}/${pagina}`)).size ===
  entradas.length;

const accesosAMedias = ({ nucleos }: EstadoDeTraduccion) =>
  nucleos.flatMap(({ tarea }) => (tarea?.tipo === 'acceder' ? [tarea] : []));

const invariantes: readonly Invariante<EstadoDeTraduccion>[] = [
  {
    nombre: 'cada TLB dice lo mismo que las tablas',
    seCumple: (estado) =>
      estado.nucleos.every((nucleo) =>
        [...nucleo.tlb1, ...nucleo.tlb2].every((entrada) => dicenLoMismo(estado, nucleo, entrada)),
      ),
    exigible: (estado) => seAvisa(estado) && enCalma(estado),
  },
  {
    nombre: 'ningún proceso llega a un marco que ya es de otro',
    seCumple: ({ cuentas }) => cuentas.ajenos === 0,
    exigible: seAvisa,
  },
  {
    nombre: 'una página está como mucho una vez en cada TLB',
    seCumple: ({ nucleos }) => nucleos.every(({ tlb1, tlb2 }) => sonDistintas(tlb1) && sonDistintas(tlb2)),
  },
  {
    nombre: 'ninguna TLB guarda más de lo que le cabe',
    seCumple: ({ nucleos, configuracion }) =>
      nucleos.every(
        ({ tlb1, tlb2, niveles }) =>
          tlb1.length <= configuracion.tlb1 &&
          tlb2.length <= configuracion.tlb2 &&
          niveles.length <= configuracion.cacheDeNiveles,
      ),
  },
  {
    nombre: 'cada acceso acaba con su dato o con una excepción',
    seCumple: (estado) => {
      const { accesos, datos, excepciones } = estado.cuentas;
      return accesos === datos + excepciones + accesosAMedias(estado).length;
    },
  },
  {
    nombre: 'cada línea leída se cuenta una vez',
    seCumple: (estado) => {
      const hechas = estado.hechos.reduce((suma, { lecturas }) => suma + lecturas, 0);
      const aMedias = accesosAMedias(estado).reduce((suma, { leidas }) => suma + leidas.length, 0);
      return estado.cuentas.lecturasDeTablas === hechas + aMedias;
    },
  },
];

export const motorDeTraduccion: MotorDeTraduccion = {
  id: 'lab03/traduccion',
  iniciar,
  reducir,
  siguiente,
  alternativas,
  describir,
  reloj: {
    momento: ({ cuentas }) => cuentas.lecturasDeTablas + cuentas.datos,
    describir: describirMomento,
  },
  narrar,
  piezas,
  examinar,
  invariantes,
};
