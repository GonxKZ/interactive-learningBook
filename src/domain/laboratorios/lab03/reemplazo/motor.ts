/**
 * Motor de la mesa de reemplazo de páginas: unos procesos piden páginas, la memoria solo tiene sitio
 * para unas pocas y una política decide cuál sale cada vez que falta una.
 */
import { crearAzar } from '#dominio/azar/azar.ts';
import type { Invariante, Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  cambiarVentana,
  cargar,
  claveDePagina,
  elegir,
  pedir,
  peticionEntera,
  siguientePeticion,
  suspender,
} from './atender.ts';
import { examinar, piezas } from './piezas.ts';
import { quienPide } from './planificador.ts';
import { describir, describirMomento, narrar } from './textos.ts';
import type {
  AccionDeReemplazo,
  ConfiguracionDeReemplazo,
  EstadoDeReemplazo,
  SucesoDeReemplazo,
} from './tipos.ts';
import { MARCOS_MAXIMOS, VENTANA_MAXIMA } from './tipos.ts';

export * from './tipos.ts';

export type MotorDeReemplazo = Motor<
  ConfiguracionDeReemplazo,
  EstadoDeReemplazo,
  AccionDeReemplazo,
  SucesoDeReemplazo
>;

const entre = (valor: number, minimo: number, maximo: number): number =>
  Math.min(maximo, Math.max(minimo, Math.trunc(valor)));

function iniciar(configuracion: ConfiguracionDeReemplazo): EstadoDeReemplazo {
  return {
    configuracion,
    marcos: Array.from({ length: entre(configuracion.marcos, 1, MARCOS_MAXIMOS) }, () => null),
    procesos: configuracion.programas.map(({ proceso }) => ({
      nombre: proceso,
      hechas: 0,
      suspendido: false,
      tiempo: 0,
      recientes: [],
    })),
    turno: { indice: 0, seguidas: 0 },
    manecilla: 0,
    ventana: entre(configuracion.ventana, 1, VENTANA_MAXIMA),
    azar: crearAzar(configuracion.semilla),
    disco: {},
    escrituras: {},
    enCurso: null,
    atendidas: [],
    estancias: [],
    instante: 0,
    cuentas: {
      aciertos: 0,
      fallos: 0,
      lecturasDeDisco: 0,
      paginasACero: 0,
      escriturasEnDisco: 0,
      escriturasPerdidas: 0,
      ns: 0,
      nsUtiles: 0,
      ocupacion: 0,
    },
  };
}

function reducir(estado: EstadoDeReemplazo, accion: AccionDeReemplazo) {
  switch (accion.tipo) {
    case 'siguiente-peticion':
      return siguientePeticion(estado);
    case 'elegir':
      return elegir(estado);
    case 'cargar':
      return cargar(estado);
    case 'peticion-entera':
      return peticionEntera(estado);
    case 'pedir':
      return pedir(estado, accion);
    case 'suspender':
      return suspender(estado, accion.proceso, true);
    case 'reanudar':
      return suspender(estado, accion.proceso, false);
    case 'cambiar-ventana':
      return cambiarVentana(estado, accion.ventana);
  }
}

function siguiente(estado: EstadoDeReemplazo): AccionDeReemplazo | null {
  const { enCurso, configuracion } = estado;
  if (configuracion.detalle === 'peticiones') {
    return enCurso === null && quienPide(estado) === null ? null : { tipo: 'peticion-entera' };
  }
  if (enCurso !== null) return { tipo: enCurso.fase };
  return quienPide(estado) === null ? null : { tipo: 'siguiente-peticion' };
}

const enCursoCuenta = ({ enCurso }: EstadoDeReemplazo): number => (enCurso === null ? 0 : 1);

const invariantes: readonly Invariante<EstadoDeReemplazo>[] = [
  {
    nombre: 'ninguna página está en dos marcos a la vez',
    seCumple: ({ marcos }) => {
      const claves = marcos.flatMap((marco) => (marco === null ? [] : [claveDePagina(marco)]));
      return new Set(claves).size === claves.length;
    },
  },
  {
    nombre:
      'cada página que está en un marco tiene abierta su estancia, y las que salieron la tienen cerrada',
    seCumple: ({ marcos, estancias }) => {
      const dentro = marcos.flatMap((marco, indice) =>
        marco === null ? [] : [`${claveDePagina(marco)} ${indice} ${marco.cargadaEn}`],
      );
      const abiertas = estancias.flatMap((una) =>
        una.hasta === null ? [`${claveDePagina(una)} ${una.marco} ${una.desde}`] : [],
      );
      return dentro.toSorted().join() === abiertas.toSorted().join();
    },
  },
  {
    nombre: 'cada petición es un acierto o un fallo',
    seCumple: (estado) => {
      const { cuentas, atendidas } = estado;
      const aciertos = atendidas.filter(({ resultado }) => resultado === 'acierto').length;
      return (
        cuentas.aciertos === aciertos &&
        cuentas.fallos === atendidas.length - aciertos + enCursoCuenta(estado)
      );
    },
  },
  {
    nombre: 'cada fallo atendido trae la página del disco o la llena de ceros',
    seCumple: ({ cuentas, atendidas }) =>
      cuentas.lecturasDeDisco === atendidas.filter(({ origen }) => origen === 'disco').length &&
      cuentas.paginasACero === atendidas.filter(({ origen }) => origen === 'ceros').length,
  },
  {
    nombre: 'el tiempo es el de los accesos a memoria más el de las lecturas y escrituras del disco',
    seCumple: ({ cuentas, atendidas, configuracion }) =>
      cuentas.nsUtiles === configuracion.nsMemoria * atendidas.length &&
      cuentas.ns ===
        cuentas.nsUtiles + configuracion.nsDisco * (cuentas.lecturasDeDisco + cuentas.escriturasEnDisco),
  },
  {
    nombre: 'ninguna escritura se pierde',
    seCumple: ({ marcos, disco, escrituras }) =>
      Object.entries(escrituras).every(([clave, hechas]) => {
        const enMemoria = marcos.find((marco) => marco !== null && claveDePagina(marco) === clave);
        return (enMemoria?.version ?? disco[clave] ?? 0) === hechas;
      }),
    exigible: ({ configuracion }) => configuracion.escribirSucias,
  },
  {
    nombre: 'con el conjunto de trabajo, cada proceso solo guarda en memoria páginas de su ventana',
    seCumple: ({ configuracion, marcos, procesos, ventana }) =>
      configuracion.politica !== 'conjunto-de-trabajo' ||
      marcos.every((marco) => {
        if (marco === null) return true;
        const proceso = procesos.find(({ nombre }) => nombre === marco.proceso);
        return proceso !== undefined && marco.usadaEnSuTiempo > proceso.tiempo - ventana;
      }),
  },
  {
    nombre: 'la manecilla apunta a un marco',
    seCumple: ({ manecilla, marcos }) =>
      Number.isSafeInteger(manecilla) && manecilla >= 0 && manecilla < marcos.length,
  },
];

export const motorDeReemplazo: MotorDeReemplazo = {
  id: 'lab03/reemplazo',
  iniciar,
  reducir,
  siguiente,
  describir,
  reloj: { momento: ({ cuentas }) => cuentas.ns, describir: describirMomento },
  narrar,
  piezas,
  examinar,
  invariantes,
};
