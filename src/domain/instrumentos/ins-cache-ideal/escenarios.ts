import type { Escenario } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { total } from './estado.ts';
import type { Accion, Configuracion, Estado } from './motor.ts';

type Escena = Escenario<Configuracion, Estado, Accion>;

const traidas = ({ estado }: { readonly estado: Estado }): number => total(estado.traidas);
const deB = ({ estado }: { readonly estado: Estado }): number => estado.traidas.b;

/** Cuántos de los límites pasa un número. */
const tramo = (valor: number, limites: readonly number[]): number =>
  limites.filter((limite) => valor >= limite).length;

export const escenarios: readonly [Escena, ...Escena[]] = [
  {
    id: 'con-teselas',
    titulo: 'Las mismas cuentas en otro orden',
    invitacion:
      'En la caché caben 16 líneas, y cada matriz ocupa 32. Al otro lado se hacen las mismas multiplicaciones por teselas de 8. Mira cuántas veces se trae cada línea de b.',
    configuracion: { tesela: 16, cabida: 16 },
    comparar: {
      rotulos: ['Sin teselas', 'Teselas de 8'],
      configuracion: { tesela: 8, cabida: 16 },
    },
    horizonte: 16,
    fotogramas: [0, 1, 4, 16],
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿Cuántas líneas trae el que va sin teselas por cada una que trae el otro?',
      opciones: ['Una', 'Dos o tres', 'Más de veinte'],
      correcta: ([entera, partida]) => tramo(traidas(entera) / Math.max(traidas(partida), 1), [1.5, 20]),
      explicacion: ([entera, partida]) =>
        `Sin teselas son ${numeroEscrito(traidas(entera))} líneas, y ${numeroEscrito(deB(entera))} son de b. Una columna de b toca 16 líneas, y con las de a y c ya no caben, así que al pasar a la columna siguiente no queda ninguna. Con teselas de 8 son ${numeroEscrito(traidas(partida))}, y cada línea de b se trae ${numeroEscrito(deB(partida) / 32)} veces.`,
    },
  },
  {
    id: 'demasiado-grande',
    titulo: 'Una tesela que no cabe',
    invitacion:
      'La caché es ahora la mitad, 8 líneas, y una tesela de 8 por 8 ocupa justo eso. Compárala con una de 4.',
    configuracion: { tesela: 8, cabida: 8 },
    comparar: {
      rotulos: ['Teselas de 8', 'Teselas de 4'],
      configuracion: { tesela: 4, cabida: 8 },
    },
    horizonte: 16,
    fotogramas: [0, 1, 8, 16],
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿Cuál de las dos trae más líneas?',
      opciones: ['La de 8', 'La de 4', 'Traen parecidas'],
      correcta: ([grande, pequena]) => {
        const veces = traidas(grande) / Math.max(traidas(pequena), 1);
        if (veces > 1.2) return 0;
        return veces < 0.8 ? 1 : 2;
      },
      explicacion: ([grande, pequena]) =>
        `Con teselas de 8 son ${numeroEscrito(traidas(grande))} y con teselas de 4, ${numeroEscrito(traidas(pequena))}. La de b ocuparía la caché entera, y hacen falta además una línea de a y otra de c. Por una línea que falta se pierden todas, porque siempre sale la que se va a necesitar antes.`,
    },
  },
  {
    id: 'mas-cache',
    titulo: 'El doble de caché y el mismo programa',
    invitacion: 'Los dos van por teselas de 8. En la segunda caché caben el doble de líneas.',
    configuracion: { tesela: 8, cabida: 16 },
    comparar: {
      rotulos: ['16 líneas', '32 líneas'],
      configuracion: { tesela: 8, cabida: 32 },
    },
    horizonte: 16,
    fotogramas: [0, 2, 8, 16],
    prediccion: {
      segun: 'las-dos-historias',
      pregunta: '¿Cuántas líneas se traen con la caché grande?',
      opciones: ['Casi las mismas', 'La mitad', 'La cuarta parte'],
      correcta: ([justa, doble]) => tramo(traidas(justa) / Math.max(traidas(doble), 1), [1.5, 3]),
      explicacion: ([justa, doble]) =>
        `La pequeña trae ${numeroEscrito(traidas(justa))} y la grande, ${numeroEscrito(traidas(doble))}. El programa sigue trabajando con los mismos trozos pequeños y no se entera de que ahora caben otros mayores.`,
    },
  },
  {
    id: 'libre',
    titulo: 'Tu tesela y tu caché',
    invitacion: 'Elige las dos cosas. Para cada caché, busca la tesela con la que menos líneas se traen.',
    configuracion: { tesela: 4, cabida: 32 },
    horizonte: 16,
    fotogramas: [0, 16],
  },
];
