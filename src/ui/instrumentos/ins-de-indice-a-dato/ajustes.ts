/** Lo que se cambia: en la tabla, los tamaños, y en la imagen, qué casilla se sigue. */
import type { Configuracion, Par } from '#dominio/instrumentos/ins-de-indice-a-dato/motor.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

/** La tabla se puede agrandar hasta aquí. La imagen es más grande, y se queda como está. */
const COLUMNAS = 16;
const FILAS = 10;
const esTabla = ({ datos }: Configuracion): boolean => datos[0] <= COLUMNAS;
const esImagen = (configuracion: Configuracion): boolean => !esTabla(configuracion);

const conEje = ([x, y]: Par, eje: 0 | 1, valor: number): Par => (eje === 0 ? [valor, y] : [x, valor]);

/** Con otros tamaños se sigue siempre la última casilla, que es la que más cerca está de quedarse fuera. */
const conTamanos = (
  configuracion: Configuracion,
  cambia: Partial<Pick<Configuracion, 'datos' | 'bloque'>>,
) => {
  const { datos, ...resto } = { ...configuracion, ...cambia };
  return { ...resto, datos, casilla: [datos[0] - 1, datos[1] - 1] as const };
};

const tamano = (eje: 0 | 1, rotulo: string, minimo: number, maximo: number): Ajuste<Configuracion> => ({
  clase: 'numero',
  id: `datos-${String(eje)}`,
  rotulo,
  minimo,
  maximo,
  disponible: esTabla,
  // La imagen se pasa del máximo. Allí este ajuste no sale, pero se lee.
  leer: ({ datos }) => Math.min(maximo, datos[eje]),
  poner: (configuracion, valor) =>
    conTamanos(configuracion, { datos: conEje(configuracion.datos, eje, valor) }),
});

const lado = (eje: 0 | 1, rotulo: string): Ajuste<Configuracion> => ({
  clase: 'elegir',
  id: `bloque-${String(eje)}`,
  rotulo,
  opciones: ['2', '4', '8', '16'].map((valor) => ({ valor, rotulo: valor })),
  disponible: esTabla,
  leer: ({ bloque }) => String(bloque[eje]),
  poner: (configuracion, valor) =>
    conTamanos(configuracion, { bloque: conEje(configuracion.bloque, eje, Number(valor)) }),
});

const seguida = (eje: 0 | 1, rotulo: string, maximo: number): Ajuste<Configuracion> => ({
  clase: 'numero',
  id: `casilla-${String(eje)}`,
  rotulo,
  minimo: 0,
  maximo,
  disponible: esImagen,
  leer: ({ casilla }) => casilla?.[eje] ?? 0,
  poner: (configuracion, valor) => ({
    ...configuracion,
    casilla: conEje(configuracion.casilla ?? [0, 0], eje, valor),
  }),
});

export const ajustes: readonly Ajuste<Configuracion>[] = [
  tamano(0, 'Columnas de la tabla', 4, COLUMNAS),
  tamano(1, 'Filas de la tabla', 2, FILAS),
  lado(0, 'Hilos del bloque a lo ancho'),
  lado(1, 'Hilos del bloque a lo alto'),
  seguida(0, 'Columna', 99),
  seguida(1, 'Fila', 49),
];

export const ajustables = ['tabla-de-10-por-6', 'imagen-de-100-por-50'];
