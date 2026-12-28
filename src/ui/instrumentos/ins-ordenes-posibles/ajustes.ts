/** Con lo que se monta la línea propia: qué une las dos llamadas, qué devuelven y con qué edición se compila. */
import { desmontar, lineaDe, montar } from '#dominio/instrumentos/ins-ordenes-posibles/dos-llamadas.ts';
import { SIGNOS, TIPOS } from '#dominio/instrumentos/ins-ordenes-posibles/estado.ts';
import type { Configuracion, Signo, Tipo } from '#dominio/instrumentos/ins-ordenes-posibles/estado.ts';
import { EDICIONES } from '#dominio/instrumentos/ins-ordenes-posibles/textos.ts';
import type { Ajuste } from '../../laboratorio/vista.ts';

const DEVUELVEN: Readonly<Record<Tipo, string>> = { numeros: 'números', clase: 'objetos de una clase' };

const montada = ({ expresion }: Configuracion): { readonly signo: Signo; readonly tipo: Tipo } =>
  desmontar(expresion) ?? { signo: 'suma', tipo: 'numeros' };

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'elegir',
    id: 'signo',
    rotulo: 'La línea',
    opciones: SIGNOS.map((valor) => ({ valor, rotulo: `\`${lineaDe(valor)}\`` })),
    leer: (configuracion) => montada(configuracion).signo,
    poner: (configuracion, valor) => {
      const signo = SIGNOS.find((uno) => uno === valor);
      return signo === undefined
        ? configuracion
        : { ...configuracion, expresion: montar(signo, montada(configuracion).tipo) };
    },
  },
  {
    clase: 'elegir',
    id: 'tipo',
    rotulo: 'Las llamadas devuelven',
    ayuda: 'Con una clase, el signo es una función que ha escrito alguien.',
    opciones: TIPOS.map((valor) => ({ valor, rotulo: DEVUELVEN[valor] })),
    leer: (configuracion) => montada(configuracion).tipo,
    poner: (configuracion, valor) => {
      const tipo = TIPOS.find((uno) => uno === valor);
      return tipo === undefined
        ? configuracion
        : { ...configuracion, expresion: montar(montada(configuracion).signo, tipo) };
    },
  },
  {
    clase: 'elegir',
    id: 'edicion',
    rotulo: 'Se compila como',
    opciones: [
      { valor: 'cpp14', rotulo: EDICIONES.cpp14 },
      { valor: 'cpp17', rotulo: EDICIONES.cpp17 },
    ],
    leer: ({ edicion }) => edicion,
    poner: (configuracion, valor) => ({
      ...configuracion,
      edicion: valor === 'cpp14' ? 'cpp14' : 'cpp17',
    }),
  },
];
