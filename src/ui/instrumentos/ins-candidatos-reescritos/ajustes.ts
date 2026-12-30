/** Lo que se pregunta: con qué operador, y qué hay a cada lado. Los operadores de la clase se tocan en el dibujo. */
import type { Configuracion } from '#dominio/instrumentos/ins-candidatos-reescritos/instrumento.ts';
import { OPERADORES } from '#dominio/instrumentos/ins-candidatos-reescritos/reescribir.ts';
import type { Ajuste } from '#ui/laboratorio/vista.ts';

const LADOS = [
  { valor: 'a-b', rotulo: '`a` y `b`', izquierda: 'a', derecha: 'b' },
  { valor: 'b-a', rotulo: '`b` y `a`', izquierda: 'b', derecha: 'a' },
  { valor: '15-b', rotulo: '`15` y `b`', izquierda: '15', derecha: 'b' },
  { valor: 'a-15', rotulo: '`a` y `15`', izquierda: 'a', derecha: '15' },
] as const;

export const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    clase: 'elegir',
    id: 'operador',
    rotulo: 'El operador',
    opciones: OPERADORES.map((uno) => ({ valor: uno, rotulo: `\`${uno}\`` })),
    leer: ({ operador }) => operador,
    poner: (configuracion, valor) => ({
      ...configuracion,
      operador: OPERADORES.find((uno) => uno === valor) ?? configuracion.operador,
    }),
  },
  {
    clase: 'elegir',
    id: 'lados',
    rotulo: 'A cada lado',
    opciones: LADOS.map(({ valor, rotulo }) => ({ valor, rotulo })),
    leer: ({ izquierda, derecha }) => `${izquierda}-${derecha}`,
    poner: (configuracion, valor) => {
      const suyos = LADOS.find((uno) => uno.valor === valor);
      return suyos === undefined
        ? configuracion
        : { ...configuracion, izquierda: suyos.izquierda, derecha: suyos.derecha };
    },
  },
];
