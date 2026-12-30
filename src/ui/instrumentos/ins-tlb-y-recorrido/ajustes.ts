/** Lo que se puede cambiar en la escena libre antes de empezar. */
import type { Configuracion } from '#dominio/instrumentos/ins-tlb-y-recorrido/motor.ts';
import { ENTEROS_POR_PAGINA } from '#dominio/instrumentos/ins-tlb-y-recorrido/recorrido.ts';
import type { Recorrido } from '#dominio/instrumentos/ins-tlb-y-recorrido/recorrido.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

type Array = Extract<Recorrido, { forma: 'array' }>;
type Matriz = Extract<Recorrido, { forma: 'matriz' }>;

const PAGINAS_MAXIMAS = 16;
const HUECOS_MAXIMOS = 16;

const paginasDe = ({ recorrido }: Configuracion): number =>
  recorrido.forma === 'array' ? recorrido.enteros / ENTEROS_POR_PAGINA : recorrido.filas;

const unArray = (paginas: number): Array => ({
  forma: 'array',
  enteros: paginas * ENTEROS_POR_PAGINA,
  paso: ENTEROS_POR_PAGINA,
  vueltas: 3,
});
const unaMatriz = (filas: number, orden: Matriz['orden']): Matriz => ({
  forma: 'matriz',
  filas,
  ancho: ENTEROS_POR_PAGINA,
  columnas: 4,
  orden,
});

const laDeUnArray = ({ recorrido }: Configuracion): Array =>
  recorrido.forma === 'array' ? recorrido : unArray(recorrido.filas);
const laDeUnaMatriz = (configuracion: Configuracion): Matriz =>
  configuracion.recorrido.forma === 'matriz'
    ? configuracion.recorrido
    : unaMatriz(paginasDe(configuracion), 'por-filas');

/** Un ajuste de cómo se lee un array. Si se estaba leyendo una matriz, se pasa a un array. */
const delArray = (
  leer: (recorrido: Array) => number,
  poner: (recorrido: Array, valor: number) => Recorrido,
) => ({
  disponible: ({ recorrido }: Configuracion): boolean => recorrido.forma === 'array',
  leer: (configuracion: Configuracion): number => leer(laDeUnArray(configuracion)),
  poner: (configuracion: Configuracion, valor: number): Configuracion => ({
    ...configuracion,
    recorrido: poner(laDeUnArray(configuracion), valor),
  }),
});

/** Y uno de cómo se lee una matriz. */
const deLaMatriz = (
  leer: (recorrido: Matriz) => number,
  poner: (recorrido: Matriz, valor: number) => Recorrido,
) => ({
  disponible: ({ recorrido }: Configuracion): boolean => recorrido.forma === 'matriz',
  leer: (configuracion: Configuracion): number => leer(laDeUnaMatriz(configuracion)),
  poner: (configuracion: Configuracion, valor: number): Configuracion => ({
    ...configuracion,
    recorrido: poner(laDeUnaMatriz(configuracion), valor),
  }),
});

const PASOS = [1024, 256, 1] as const;

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'numero',
    id: 'huecos',
    rotulo: 'Huecos de la TLB',
    minimo: 1,
    maximo: HUECOS_MAXIMOS,
    leer: ({ entradas }) => entradas,
    poner: (configuracion, entradas) => ({ ...configuracion, entradas }),
  },
  {
    clase: 'elegir',
    id: 'reemplazo',
    rotulo: 'Cuando no queda sitio',
    opciones: [
      { valor: 'la-mas-antigua', rotulo: 'Sale la que lleva más sin usarse' },
      { valor: 'al-azar', rotulo: 'Sale una al azar' },
    ],
    leer: ({ reemplazo }) => reemplazo,
    poner: (configuracion, valor) => ({
      ...configuracion,
      reemplazo: valor === 'al-azar' ? 'al-azar' : 'la-mas-antigua',
    }),
  },
  {
    clase: 'numero',
    id: 'semilla',
    rotulo: 'Otra tirada',
    ayuda: 'Cada número elige otras.',
    minimo: 1,
    maximo: 20,
    disponible: ({ reemplazo }) => reemplazo === 'al-azar',
    leer: ({ semilla }) => semilla,
    poner: (configuracion, semilla) => ({ ...configuracion, semilla }),
  },
  {
    clase: 'elegir',
    id: 'forma',
    rotulo: 'Qué lee el bucle',
    opciones: [
      { valor: 'array', rotulo: 'Un array, dando vueltas' },
      { valor: 'por-filas', rotulo: 'Una matriz, por filas' },
      { valor: 'por-columnas', rotulo: 'Una matriz, por columnas' },
    ],
    leer: ({ recorrido }) => (recorrido.forma === 'array' ? 'array' : recorrido.orden),
    poner: (configuracion, valor) => {
      const paginas = paginasDe(configuracion);
      if (valor === 'array') return { ...configuracion, recorrido: unArray(paginas) };
      const orden = valor === 'por-filas' ? 'por-filas' : 'por-columnas';
      const { recorrido } = configuracion;
      return {
        ...configuracion,
        recorrido: recorrido.forma === 'matriz' ? { ...recorrido, orden } : unaMatriz(paginas, orden),
      };
    },
  },
  {
    clase: 'numero',
    id: 'paginas',
    rotulo: 'Páginas que ocupa',
    minimo: 1,
    maximo: PAGINAS_MAXIMAS,
    ...delArray(
      ({ enteros }) => enteros / ENTEROS_POR_PAGINA,
      (recorrido, paginas) => ({ ...recorrido, enteros: paginas * ENTEROS_POR_PAGINA }),
    ),
  },
  {
    clase: 'elegir',
    id: 'paso',
    rotulo: 'Cuántos enteros lee de cada página',
    opciones: PASOS.map((paso) => ({
      valor: String(paso),
      rotulo: paso === 1 ? 'Todos, uno detrás de otro' : paso === 1024 ? 'Uno' : `${1024 / paso}`,
    })),
    disponible: ({ recorrido }) => recorrido.forma === 'array',
    leer: (configuracion) => String(laDeUnArray(configuracion).paso),
    poner: (configuracion, valor) => {
      const paso = PASOS.find((uno) => String(uno) === valor) ?? ENTEROS_POR_PAGINA;
      return { ...configuracion, recorrido: { ...laDeUnArray(configuracion), paso } };
    },
  },
  {
    clase: 'numero',
    id: 'vueltas',
    rotulo: 'Vueltas',
    minimo: 1,
    maximo: 4,
    ...delArray(
      ({ vueltas }) => vueltas,
      (recorrido, vueltas) => ({ ...recorrido, vueltas }),
    ),
  },
  {
    clase: 'numero',
    id: 'filas',
    rotulo: 'Filas',
    ayuda: 'Cada fila ocupa una página.',
    minimo: 1,
    maximo: PAGINAS_MAXIMAS,
    ...deLaMatriz(
      ({ filas }) => filas,
      (recorrido, filas) => ({ ...recorrido, filas }),
    ),
  },
  {
    clase: 'numero',
    id: 'columnas',
    rotulo: 'Columnas que suma',
    minimo: 1,
    maximo: 4,
    ...deLaMatriz(
      ({ columnas }) => columnas,
      (recorrido, columnas) => ({ ...recorrido, columnas }),
    ),
  },
];
