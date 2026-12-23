/**
 * Motor de la mesa de fallos de página: cada proceso tiene direcciones reservadas, y el sistema operativo
 * pone un marco detrás la primera vez que alguien las usa.
 */
import type { Invariante, Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { proporcional, proximaOrden, usosDeMarcos } from './consultas.ts';
import { tomarMarco } from './marcos.ts';
import { mandar, ordenEntera, paso } from './ordenes.ts';
import { examinar, piezas } from './piezas.ts';
import { describir, describirMomento, narrar } from './textos.ts';
import type {
  AccionDeFallos,
  ConfiguracionDeFallos,
  EstadoDeFallos,
  Proceso,
  SucesoDeFallos,
} from './tipos.ts';

export * from './tipos.ts';

export type MotorDeFallos = Motor<ConfiguracionDeFallos, EstadoDeFallos, AccionDeFallos, SucesoDeFallos>;

const nuevo = (nombre: string): Proceso => ({
  nombre,
  regiones: [],
  tabla: {},
  menores: 0,
  mayores: 0,
  copias: 0,
  senal: null,
});

function iniciar(configuracion: ConfiguracionDeFallos): EstadoDeFallos {
  const { marcos, archivos, procesos } = configuracion;
  const vacio: EstadoDeFallos = {
    configuracion,
    procesos: procesos.map(nuevo),
    marcos: Array.from({ length: marcos }, () => null),
    cache: {},
    disco: Object.fromEntries(archivos.map(({ nombre, paginas }) => [nombre, paginas])),
    empezadas: 0,
    enCurso: null,
    hechos: [],
    cuentas: {
      accesos: 0,
      menores: 0,
      mayores: 0,
      copias: 0,
      lecturasDeDisco: 0,
      escriturasEnDisco: 0,
      aCero: 0,
    },
    creadas: 0,
  };
  const yaLeidas = archivos.flatMap(({ nombre, paginas, enMemoria = [] }) =>
    enMemoria.map((pagina) => ({
      contenido: paginas[pagina] ?? '',
      cache: { objeto: nombre, pagina },
      sucio: false,
    })),
  );
  return yaLeidas.reduce((estado, marco) => tomarMarco(estado, marco, null).estado, vacio);
}

function reducir(estado: EstadoDeFallos, accion: AccionDeFallos) {
  switch (accion.tipo) {
    case 'paso':
      return paso(estado);
    case 'orden-entera':
      return ordenEntera(estado);
    case 'mandar':
      return mandar(estado, accion.orden);
  }
}

function siguiente(estado: EstadoDeFallos): AccionDeFallos | null {
  if (estado.enCurso === null && proximaOrden(estado) === null) return null;
  return { tipo: estado.configuracion.detalle === 'pasos' ? 'paso' : 'orden-entera' };
}

/** Un marco conseguido para el fallo que está a medias todavía no lo usa nadie. */
const loEspera = ({ enCurso }: EstadoDeFallos, marco: number): boolean => enCurso?.marco === marco;

const CASI = 1e-9;

const invariantes: readonly Invariante<EstadoDeFallos>[] = [
  {
    nombre: 'ningún marco se queda ocupado sin que lo use nadie',
    seCumple: (estado) => {
      const usos = usosDeMarcos(estado);
      return estado.marcos.every(
        (marco, cual) => marco?.cache !== null || usos.has(cual) || loEspera(estado, cual),
      );
    },
  },
  {
    nombre: 'la tabla de páginas no lleva nunca a un marco libre',
    seCumple: (estado) =>
      [...usosDeMarcos(estado).keys()].every((marco) => (estado.marcos[marco] ?? null) !== null),
  },
  {
    nombre: 'si dos procesos usan el mismo marco privado, ninguno puede escribir en él sin avisar',
    seCumple: (estado) => {
      const usos = usosDeMarcos(estado);
      return estado.procesos.every(({ tabla }) =>
        Object.values(tabla).every(
          ({ marco, escribible }) =>
            !escribible ||
            marco === null ||
            estado.marcos[marco]?.cache !== null ||
            (usos.get(marco) ?? 0) <= 1,
        ),
      );
    },
    exigible: ({ configuracion }) => configuracion.protegerAlCopiar,
  },
  {
    nombre: 'en la página de ceros no puede escribir nadie',
    seCumple: ({ procesos }) =>
      procesos.every(({ tabla }) =>
        Object.values(tabla).every(({ marco, escribible }) => marco !== null || !escribible),
      ),
  },
  {
    nombre: 'cada página de un archivo está en la memoria una vez como mucho, y la caché sabe dónde',
    seCumple: ({ marcos, cache }) => {
      const apuntadas = Object.entries(cache).flatMap(([objeto, paginas]) =>
        Object.entries(paginas).map(([pagina, marco]) => `${objeto}/${pagina}/${marco}`),
      );
      const guardadas = marcos.flatMap((marco, cual) => {
        const suya = marco?.cache ?? null;
        return suya === null ? [] : [`${suya.objeto}/${suya.pagina}/${cual}`];
      });
      return JSON.stringify(apuntadas.toSorted()) === JSON.stringify(guardadas.toSorted());
    },
  },
  {
    nombre: 'las partes de los procesos suman los marcos que usan entre todos',
    seCumple: (estado) => {
      const suma = estado.procesos.reduce((total, { nombre }) => total + proporcional(estado, nombre), 0);
      return Math.abs(suma - usosDeMarcos(estado).size) < CASI;
    },
  },
  {
    nombre: 'cada fallo es menor o mayor, y solo los mayores han ido al disco',
    seCumple: ({ hechos, cuentas, enCurso }) => {
      const atendidos = hechos.filter(({ fallo }) => fallo !== null);
      const aMedias = enCurso?.fase === 'repetir' ? 1 : 0;
      return (
        cuentas.menores + cuentas.mayores === atendidos.length + aMedias &&
        atendidos.every(({ fallo, origen }) => (fallo === 'mayor') === (origen === 'disco'))
      );
    },
  },
];

export const motorDeFallos: MotorDeFallos = {
  id: 'lab03/fallos',
  iniciar,
  reducir,
  siguiente,
  describir,
  reloj: {
    momento: ({ cuentas }) => cuentas.menores + cuentas.mayores,
    describir: describirMomento,
  },
  narrar,
  piezas,
  examinar,
  invariantes,
};
