/** Lo que tiene que cumplir un motor de almacenamiento, comprobado en cada estado en el que hay luz. */
import type { Invariante } from '#dominio/laboratorios/nucleo/motor.ts';
import { RAIZ, adelantadas, hojasDe, paginaDe } from './arbol.ts';
import type { Regla } from './comun.ts';
import { atiende, incumplidas } from './estado.ts';
import type { EstadoDeAlmacen } from './estado.ts';
import { sePisan, tablasDe } from './lsm.ts';

/** En el disco no hay ninguna página con un cambio que el registro no conozca. */
const elRegistroVaDelante = ({ datos }: EstadoDeAlmacen): boolean =>
  datos.clase === 'lsm' || adelantadas(datos).length === 0;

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
export const ULTIMA_VERSION = 'una consulta devuelve la última versión';
export const REGISTRO_DELANTE = 'el registro va por delante de las páginas';
export const ARBOL_BIEN = 'las hojas van en orden y a la misma altura';
export const TABLAS_BIEN = 'las tablas de un nivel no se pisan';

/** Lo que cada regla sostiene. Al quitarla deja de exigirse, y la mesa enseña cómo se rompe. */
const SOSTIENE: Readonly<Record<Regla, readonly string[]>> = {
  'apuntar-antes-de-contestar': [NADA_SE_PIERDE, ULTIMA_VERSION],
  // Un apunte perdido deja libre su número, y al repetirlo la página parece tener ya el cambio que lo lleve.
  'apuntar-antes-de-escribir-la-pagina': [NADA_SE_PIERDE, ULTIMA_VERSION, REGISTRO_DELANTE],
  'guardar-la-pagina-entera': [NADA_SE_PIERDE, ULTIMA_VERSION],
  'estrenar-antes-de-tirar': [NADA_SE_PIERDE, ULTIMA_VERSION],
  'guardar-las-lapidas': [NADA_SE_PIERDE, ULTIMA_VERSION],
};

/**
 * El árbol aguanta casi siempre, aunque falte una regla: una división se apunta con todas sus páginas enteras, y una
 * rama rota se repone. Solo se tuerce si se rompen todas las hojas, o si una rama llega al disco sin apuntarse y,
 * después del corte, lleva a hojas que no están.
 */
function elArbolPuedeTorcerse({ datos, cortes, escena: { quitadas } }: EstadoDeAlmacen): boolean {
  if (datos.clase === 'lsm') return false;
  if (quitadas.includes('guardar-la-pagina-entera') && hojasDe(datos).length === 0) return true;
  return (
    quitadas.includes('apuntar-antes-de-escribir-la-pagina') &&
    cortes > 0 &&
    paginaDe(datos, RAIZ)?.tipo !== 'hoja'
  );
}

const vigilar = (
  nombre: string,
  seCumple: (estado: EstadoDeAlmacen) => boolean,
  puedeRomperse: (estado: EstadoDeAlmacen) => boolean = () => false,
): Invariante<EstadoDeAlmacen> => ({
  nombre,
  seCumple,
  exigible: (estado) =>
    !estado.escena.quitadas.some((regla) => SOSTIENE[regla].includes(nombre)) && !puedeRomperse(estado),
});

export const invariantesDeAlmacen: readonly Invariante<EstadoDeAlmacen>[] = [
  vigilar(NADA_SE_PIERDE, (estado) => incumplidas(estado).length === 0),
  vigilar(ULTIMA_VERSION, ({ equivocadas }) => equivocadas.length === 0),
  vigilar(REGISTRO_DELANTE, elRegistroVaDelante),
  vigilar(ARBOL_BIEN, elArbolEstaBien, elArbolPuedeTorcerse),
  vigilar(TABLAS_BIEN, lasTablasEstanBien),
];
