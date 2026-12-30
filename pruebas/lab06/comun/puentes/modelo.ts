/** Lo que dice el modelo de un programa, con el mismo formato con el que se lee de `javap`. */
import { compilar } from '#dominio/laboratorios/lab06/comun/genericos-java.ts';
import type { ClaseGenerica } from '#dominio/laboratorios/lab06/comun/genericos-java.ts';

export const loQueDiceElModelo = (clases: readonly ClaseGenerica[]): readonly string[] =>
  compilar(clases)
    .flatMap(({ nombre, metodos, puentes }) => {
      const origen = clases.find((una) => una.nombre === nombre);
      const esInterfaz = origen?.esInterfaz === true;
      // Si el método es heredado, la instrucción nombra a la clase padre, aunque esté escrito más arriba.
      const padre = origen?.padre;
      const superior = padre !== null && padre !== undefined && 'clase' in padre ? padre.clase : '';
      return [
        ...metodos.map(({ metodo, descriptor, firma }) =>
          [`${nombre}.${metodo.nombre}${descriptor}`, ...(firma === null ? [] : [firma])].join(' '),
        ),
        ...puentes.map((puente) => {
          const { llama, conversiones, alVolver } = puente;
          const propio = llama.clase === nombre;
          const orden = propio ? (esInterfaz ? 'invokeinterface' : 'invokevirtual') : 'invokespecial';
          const hace = [
            ...conversiones.flatMap((una) => (una === null ? [] : [`(${una})`])),
            `${orden} ${propio ? '' : `${superior}.`}${puente.nombre}:${llama.descriptor}`,
            ...(alVolver === null ? [] : [`(${alVolver})`]),
          ];
          return `${nombre}.${puente.nombre}${puente.descriptor} puente: ${hace.join(' ')}`;
        }),
      ];
    })
    .toSorted();
