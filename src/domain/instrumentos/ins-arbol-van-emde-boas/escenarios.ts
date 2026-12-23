import type { Escenario } from '#dominio/laboratorios/nucleo/motor.ts';
import { sitios } from './narracion.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

type Escena = Escenario<Configuracion, Estado, Accion>;

const tramo = (valor: number, limites: readonly number[]): number =>
  limites.filter((limite) => valor >= limite).length;

const cuantos = ({ estado }: { readonly estado: Estado }): string =>
  sitios(estado.forma, estado.miradas.length);

export const escenarios: readonly [Escena, ...Escena[]] = [
  {
    id: 'el-siguiente',
    titulo: '¿Cuál va detrás del 4?',
    invitacion:
      'Están guardados el 2, el 3, el 4 y el 14. Un array con una casilla por número va mirando las que siguen. El árbol pregunta por grupos de cuatro.',
    configuracion: { forma: 'array', numeros: [2, 3, 4, 14], x: 4 },
    comparar: {
      rotulos: ['Array', 'Árbol'],
      configuracion: { forma: 'arbol', numeros: [2, 3, 4, 14], x: 4 },
    },
    horizonte: 10,
    fotogramas: [0, 1, 2, 3, 10],
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿Por cuántos árboles pasa el otro, si el array mira diez casillas?',
      opciones: ['Uno', 'Dos o tres', 'Más de tres'],
      correcta: ([, arbol]) => tramo(arbol.estado.miradas.length, [2, 4]),
      explicacion: ([array, arbol]) =>
        `Son ${cuantos(array)} y ${cuantos(arbol)}. En el grupo del 4 no queda nadie detrás, y el resumen dice que el siguiente grupo con algo es el 3. El menor de ese grupo ya es la respuesta, y no se busca dentro.`,
    },
  },
  {
    id: 'en-su-grupo-o-en-otro',
    titulo: 'En su grupo o en otro',
    invitacion:
      'El que va detrás del 9 está en su mismo grupo. El que va detrás del 11 está en el siguiente, y hay que pasar por el resumen.',
    configuracion: { forma: 'arbol', numeros: [1, 2, 8, 9, 11, 14], x: 9 },
    comparar: {
      rotulos: ['Detrás del 9', 'Detrás del 11'],
      configuracion: { forma: 'arbol', numeros: [1, 2, 8, 9, 11, 14], x: 11 },
    },
    horizonte: 3,
    fotogramas: [0, 1, 2, 3],
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿Cuál de las dos búsquedas pasa por más árboles?',
      opciones: ['La del 9', 'La del 11', 'Las dos por los mismos'],
      correcta: ([una, otra]) => {
        const diferencia = una.estado.miradas.length - otra.estado.miradas.length;
        if (diferencia === 0) return 2;
        return diferencia > 0 ? 0 : 1;
      },
      explicacion: ([una, otra]) =>
        `Son ${cuantos(una)} y ${cuantos(otra)}. La primera baja al grupo y no toca el resumen. La segunda va al resumen y no baja al grupo. Si hubiera que ir a los dos sitios, cada vez que los bits se partieran por la mitad habría el doble de trabajo.`,
    },
  },
  {
    id: 'libre',
    titulo: 'Los números que quieras',
    invitacion:
      'Mete y saca números del 0 al 15, y busca el que va detrás de cualquiera. Encuentra una búsqueda que acabe sin salir del primer árbol.',
    configuracion: { forma: 'arbol', numeros: [3, 5, 6, 12], x: 6 },
    horizonte: 3,
    fotogramas: [0, 3],
  },
];
