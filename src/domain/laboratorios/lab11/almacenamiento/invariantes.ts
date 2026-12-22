/** Lo que tiene que cumplir un motor de almacenamiento, comprobado en cada estado en el que hay luz. */
import type { Invariante } from '#dominio/laboratorios/nucleo/motor.ts';
import { hojasDe } from './arbol.ts';
import { buscarCelda } from './comun.ts';
import type { Regla } from './comun.ts';
import { contenido, visible } from './estado.ts';
import type { EstadoDeAlmacen } from './estado.ts';
import { sePisan, tablasDe } from './lsm.ts';

/** Con la luz apagada, o a medio recuperar, todavía no se le puede preguntar nada. */
const atiende = ({ luz, tarea }: EstadoDeAlmacen): boolean => luz && tarea?.tipo !== 'recupera';

/** La escritura que está en memoria y todavía no se ha contestado. */
const enCurso = ({ tarea }: EstadoDeAlmacen): number | null =>
  tarea?.tipo === 'confirma' ? tarea.escritura.clave : null;

/**
 * De cada clave se encuentra lo último que se confirmó, o algo más nuevo si se está escribiendo. En el LSM se
 * juntan antes todas las tablas: buscar cada clave en todas ellas, en cada paso, tarda diez veces más.
 */
function nadaSePierde(estado: EstadoDeAlmacen): boolean {
  if (!atiende(estado)) return true;
  const escribiendo = enCurso(estado);
  const hay = estado.datos.clase === 'lsm' ? contenido(estado) : null;
  return estado.confirmadas.every(({ clave, version, borra }) => {
    if (clave === escribiendo) return true;
    const encontrada = hay === null ? visible(estado, clave) : (buscarCelda(hay, clave)?.version ?? null);
    return borra ? encontrada === null : encontrada !== null && encontrada >= version;
  });
}

/** No hay ninguna versión más nueva que la última que se confirmó. */
function nadaSobra(estado: EstadoDeAlmacen): boolean {
  const escribiendo = enCurso(estado);
  return (
    !atiende(estado) ||
    contenido(estado).every(({ clave, version }) => {
      const ultima = buscarCelda(estado.confirmadas, clave);
      return clave === escribiendo || (ultima !== undefined && version <= ultima.version);
    })
  );
}

/** En el disco no hay ninguna página con un cambio que el registro no conozca. */
function elRegistroVaDelante({ datos }: EstadoDeAlmacen): boolean {
  if (datos.clase === 'lsm') return true;
  const ultimo = datos.registro.at(-1)?.lsn ?? datos.control;
  return Object.values(datos.disco).every((pagina) => pagina === null || pagina.lsn <= ultimo);
}

const crece = (claves: readonly number[]): boolean =>
  claves.every((clave, orden) => orden === 0 || (claves[orden - 1] ?? clave) < clave);

/** Las hojas están todas a la misma altura y sus claves, de izquierda a derecha, van en orden. */
function elArbolEstaBien(estado: EstadoDeAlmacen): boolean {
  const { datos } = estado;
  if (datos.clase === 'lsm' || !atiende(estado)) return true;
  const hojas = hojasDe(datos);
  return (
    new Set(hojas.map(({ altura }) => altura)).size === 1 &&
    crece(hojas.flatMap(({ hoja }) => hoja.celdas.map(({ clave }) => clave)))
  );
}

/** Cada tabla va en orden y, por debajo del nivel 0, las de un mismo nivel no se pisan. */
function lasTablasEstanBien({ datos, escena }: EstadoDeAlmacen): boolean {
  if (datos.clase === 'arbol') return true;
  return datos.manifiesto.every((_, nivel) => {
    const tablas = tablasDe(datos, nivel);
    return (
      tablas.every(({ celdas }) => crece(celdas.map(({ clave }) => clave))) &&
      (nivel === 0 ||
        escena.forma.politica === 'tamanos' ||
        tablas.every((una, orden) => tablas.slice(orden + 1).every((otra) => !sePisan(una, otra))))
    );
  });
}

export const NADA_SE_PIERDE = 'lo confirmado sigue estando';
export const NADA_SOBRA = 'no aparece nada que no se confirmara';
export const ULTIMA_VERSION = 'una consulta devuelve la última versión';
export const REGISTRO_DELANTE = 'el registro va por delante de las páginas';
export const ARBOL_BIEN = 'las hojas van en orden y a la misma altura';
export const TABLAS_BIEN = 'las tablas de un nivel no se pisan';

/** Lo que cada regla sostiene. Al quitarla deja de exigirse, y la mesa enseña cómo se rompe. */
const SOSTIENE: Readonly<Record<Regla, readonly string[]>> = {
  'apuntar-antes-de-contestar': [NADA_SE_PIERDE, ULTIMA_VERSION],
  'apuntar-antes-de-escribir-la-pagina': [NADA_SOBRA, REGISTRO_DELANTE],
  'guardar-la-pagina-entera': [NADA_SE_PIERDE, ULTIMA_VERSION],
  'estrenar-antes-de-tirar': [NADA_SE_PIERDE, ULTIMA_VERSION],
  'guardar-las-lapidas': [NADA_SE_PIERDE, ULTIMA_VERSION],
};

const vigilar = (
  nombre: string,
  seCumple: (estado: EstadoDeAlmacen) => boolean,
): Invariante<EstadoDeAlmacen> => ({
  nombre,
  seCumple,
  exigible: ({ escena }) => !escena.quitadas.some((regla) => SOSTIENE[regla].includes(nombre)),
});

export const invariantesDeAlmacen: readonly Invariante<EstadoDeAlmacen>[] = [
  vigilar(NADA_SE_PIERDE, nadaSePierde),
  vigilar(NADA_SOBRA, nadaSobra),
  vigilar(ULTIMA_VERSION, ({ equivocadas }) => equivocadas.length === 0),
  vigilar(REGISTRO_DELANTE, elRegistroVaDelante),
  vigilar(ARBOL_BIEN, elArbolEstaBien),
  vigilar(TABLAS_BIEN, lasTablasEstanBien),
];
