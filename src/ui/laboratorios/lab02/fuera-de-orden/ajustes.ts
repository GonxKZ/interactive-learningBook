/** Lo que se puede cambiar en la mesa libre antes de empezar. */
import { ensamblar } from '#dominio/laboratorios/lab02/comun/riscv/ensamblador.ts';
import type { Clase } from '#dominio/laboratorios/lab02/comun/riscv/instrucciones.ts';
import { contar } from '#dominio/laboratorios/lab02/comun/textos.ts';
import { PREVISIONES } from '#dominio/laboratorios/lab02/fuera-de-orden/tipos.ts';
import type {
  ConfiguracionDeNucleo,
  Prevision,
  Puerto,
} from '#dominio/laboratorios/lab02/fuera-de-orden/tipos.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

const APUESTA: Readonly<Record<Prevision, string>> = {
  'acierta-siempre': 'Acierta siempre',
  'no-se-toma': 'Que no se salta',
  'hacia-atras': 'Que se salta hacia atrás',
  'dos-bits': 'Lo que hizo las últimas veces',
};

const SEGUNDO_DE_MEMORIA: Puerto = { nombre: 'Memoria B', clases: ['carga'] };
const otroDeMemoria = ({ puertos }: ConfiguracionDeNucleo): boolean =>
  puertos.some(({ nombre }) => nombre === SEGUNDO_DE_MEMORIA.nombre);

const latencia = (
  clase: Clase,
  rotulo: string,
  ayuda: string,
  maximo: number,
): Ajuste<ConfiguracionDeNucleo> => ({
  clase: 'numero',
  id: `latencia-${clase}`,
  rotulo,
  ayuda,
  minimo: 1,
  maximo,
  escribir: (valor) => contar(valor, 'ciclo', 'ciclos'),
  leer: ({ latencias }) => latencias[clase],
  poner: (configuracion, valor) => ({
    ...configuracion,
    latencias: { ...configuracion.latencias, [clase]: valor },
  }),
});

const cuantas = (
  id: 'bufer' | 'anchura',
  rotulo: string,
  ayuda: string,
  minimo: number,
  maximo: number,
): Ajuste<ConfiguracionDeNucleo> => ({
  clase: 'numero',
  id,
  rotulo,
  ayuda,
  minimo,
  maximo,
  leer: (configuracion) => configuracion[id],
  poner: (configuracion, valor) => ({ ...configuracion, [id]: valor }),
});

const siONo = (
  id: 'enOrden' | 'renombrado',
  rotulo: string,
  ayuda: string,
): Ajuste<ConfiguracionDeNucleo> => ({
  clase: 'activar',
  id,
  rotulo,
  ayuda,
  leer: (configuracion) => configuracion[id],
  poner: (configuracion, valor) => ({ ...configuracion, [id]: valor }),
});

export const ajustes: readonly Ajuste<ConfiguracionDeNucleo>[] = [
  {
    clase: 'texto',
    id: 'programa',
    rotulo: 'El programa',
    ayuda: 'En ensamblador de RISC-V, una instrucción por renglón. Las etiquetas llevan dos puntos.',
    renglones: 12,
    leer: ({ programa }) => programa,
    poner: (configuracion, programa) => {
      const ensamblado = ensamblar(programa);
      const [error] = ensamblado.correcto ? [] : ensamblado.errores;
      return error === undefined
        ? { ...configuracion, programa }
        : { error: `En la línea ${String(error.linea)}: ${error.mensaje}` };
    },
  },
  cuantas('bufer', 'Sitios en el búfer', 'Las que pueden estar dentro a la vez, terminadas o no.', 2, 32),
  cuantas('anchura', 'Entran por ciclo', 'Las que se buscan y se renombran en cada ciclo.', 1, 4),
  siONo('enOrden', 'En orden', 'Ninguna empieza antes que una más vieja.'),
  siONo('renombrado', 'Con renombrado', 'Cada valor nuevo va a un registro físico distinto.'),
  {
    clase: 'activar',
    id: 'segundo-de-memoria',
    rotulo: 'Dos puertos para leer',
    ayuda: 'En cada ciclo pueden empezar dos cargas.',
    leer: otroDeMemoria,
    poner: (configuracion, puesto) => {
      const puertos = configuracion.puertos.filter(({ nombre }) => nombre !== SEGUNDO_DE_MEMORIA.nombre);
      return { ...configuracion, puertos: puesto ? [...puertos, SEGUNDO_DE_MEMORIA] : puertos };
    },
  },
  latencia('multiplicacion', 'Lo que tarda una multiplicación', 'En Zen 4 son 3 ciclos.', 12),
  latencia('entera', 'Lo que tarda una suma', 'En casi todos los núcleos es 1.', 4),
  {
    clase: 'elegir',
    id: 'prevision',
    rotulo: 'En un salto se apuesta por',
    ayuda: 'Si se falla, se tira todo lo que entró detrás.',
    opciones: PREVISIONES.map((valor) => ({ valor, rotulo: APUESTA[valor] })),
    leer: ({ prevision }) => prevision,
    poner: (configuracion, valor) => ({
      ...configuracion,
      prevision: PREVISIONES.find((una) => una === valor) ?? configuracion.prevision,
    }),
  },
];
