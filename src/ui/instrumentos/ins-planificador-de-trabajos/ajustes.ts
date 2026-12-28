/** Qué deja parado quien espera, y cuántas fibras, hilos y trabajos que esperan hay. */
import type { Configuracion } from '#dominio/instrumentos/ins-planificador-de-trabajos/motor.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

/** Lo más que se puede pedir de cada cosa. El dibujo les guarda sitio desde el principio. */
export const TOPES = { fibras: 40, hilos: 8, esperan: 20 } as const;

const PARA: readonly { readonly valor: Configuracion['para']; readonly rotulo: string }[] = [
  { valor: 'la-fibra', rotulo: 'Deja su fibra, y el hilo sigue' },
  { valor: 'el-hilo', rotulo: 'Duerme a su hilo' },
];

const cuantos = (que: keyof typeof TOPES, rotulo: string, ayuda?: string): Ajuste<Configuracion> => ({
  clase: 'numero',
  id: que,
  rotulo,
  ...(ayuda === undefined ? {} : { ayuda }),
  minimo: 1,
  maximo: TOPES[que],
  leer: (configuracion) => configuracion[que],
  poner: (configuracion, valor) => ({ ...configuracion, [que]: valor }),
});

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'elegir',
    id: 'para',
    rotulo: 'Quien espera',
    ayuda: 'Si duerme a su hilo no hacen falta fibras, porque cada hilo tiene solo su pila.',
    opciones: PARA,
    leer: ({ para }) => para,
    poner: (configuracion, valor) => ({
      ...configuracion,
      para: PARA.find((una) => una.valor === valor)?.valor ?? configuracion.para,
    }),
  },
  { ...cuantos('fibras', 'Fibras'), disponible: ({ para }) => para === 'la-fibra' },
  cuantos('hilos', 'Hilos'),
  cuantos('esperan', 'Los que lanzan y esperan', 'Sin contar al que los lanza a ellos.'),
];

export const ajustables = ['seis-que-esperan', 'cuantas-fibras'];
