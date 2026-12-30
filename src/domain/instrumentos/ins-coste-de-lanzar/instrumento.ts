/**
 * Instrumento «Lo que cuesta lanzar»: dos programas iguales que solo se diferencian en cómo avisan de un fallo. Se les llama
 * de cien en cien y se lleva la cuenta de las instrucciones que ejecuta cada uno.
 */
import type { IdPieza } from '../../compartido/identificadores.ts';
import { registrar } from '../../laboratorios/nucleo/motor.ts';
import type {
  FichaDeMesa,
  Invariante,
  Mesa,
  Motor,
  Narracion,
  PiezaViva,
} from '../../laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '../../texto/numeros.ts';
import { cuestaDeMas, instrucciones, quePagan, RECTAS, seAhorra } from './cuenta.ts';
import type { ComoAcaba, Manera } from './cuenta.ts';

const ID = 'ins-coste-de-lanzar';
export const TANDA = 100;

export interface Configuracion {
  /** A cuántas llamadas de distancia está la función que puede fallar. */
  readonly niveles: number;
  /** Falla una de cada tantas. Con 0 no falla ninguna. */
  readonly fallaCada: number;
}

/** Lo que ha pasado en un paso. Las que fallan son las últimas. */
export interface Tanda {
  readonly bien: number;
  readonly mal: number;
}
export interface Estado extends Configuracion {
  readonly tandas: readonly Tanda[];
}

export type Accion = { readonly tipo: 'seguir' } | { readonly tipo: 'fallar' };
export interface Suceso extends Tanda {
  readonly tipo: 'llamadas';
  readonly niveles: number;
  /** Lo que lleva ahorrado la excepción después. */
  readonly queda: number;
}

export const cuantas = ({ tandas }: Pick<Estado, 'tandas'>): Tanda => ({
  bien: tandas.reduce((suma, { bien }) => suma + bien, 0),
  mal: tandas.reduce((suma, { mal }) => suma + mal, 0),
});

export function gastadas(estado: Estado, manera: Manera): number {
  const { bien, mal } = cuantas(estado);
  return (
    bien * instrucciones(manera, 'bien', estado.niveles) + mal * instrucciones(manera, 'mal', estado.niveles)
  );
}

/** Lo que lleva ahorrado la excepción. Por debajo de cero van ganando los códigos. */
export const ventaja = (estado: Estado): number => gastadas(estado, 'codigo') - gastadas(estado, 'excepcion');

function reducir(
  estado: Estado,
  accion: Accion,
): { readonly estado: Estado; readonly sucesos: readonly Suceso[] } {
  const { fallaCada, niveles, tandas } = estado;
  // Los fallos que pone el lector no son de ninguna tanda, y no adelantan los que tocan.
  const antes = TANDA * tandas.filter(({ bien, mal }) => bien + mal === TANDA).length;
  const fallan =
    fallaCada === 0 ? 0 : Math.floor((antes + TANDA) / fallaCada) - Math.floor(antes / fallaCada);
  const tanda = accion.tipo === 'fallar' ? { bien: 0, mal: 1 } : { bien: TANDA - fallan, mal: fallan };
  const despues = { ...estado, tandas: [...tandas, tanda] };
  return { estado: despues, sucesos: [{ tipo: 'llamadas', ...tanda, niveles, queda: ventaja(despues) }] };
}

const quienGana = (queda: number): string =>
  queda === 0
    ? 'Van empatados'
    : `${queda > 0 ? 'La excepción lleva' : 'Los códigos llevan'} ${numeroEscrito(Math.abs(queda))} de ventaja`;

function narrar({ bien, mal, niveles, queda }: Suceso): Narracion {
  const piezas: readonly IdPieza[] = ['codigo', 'excepcion', 'ventaja'];
  if (mal === 0) {
    return {
      texto: `Cien llamadas más, y todas van bien. En cada una la excepción se ahorra ${seAhorra(niveles)} instrucciones. ${quienGana(queda)}.`,
      piezas,
    };
  }
  const cuantasFallan = mal === 1 ? 'falla una' : `fallan ${numeroEscrito(mal)}`;
  const cadaUna = mal === 1 ? 'Lanzar cuesta' : 'Cada vez, lanzar cuesta';
  return {
    texto: `${bien === 0 ? 'Ahora falla una' : `Cien llamadas más, y ${cuantasFallan}`}. ${cadaUna} ${numeroEscrito(cuestaDeMas(niveles))} instrucciones más que devolver un código, lo que se ahorra en ${numeroEscrito(quePagan(niveles))} llamadas buenas. ${quienGana(queda)}.`,
    piezas,
  };
}

const nivelesDe = (niveles: number): string => (niveles === 1 ? 'un nivel' : `${niveles} niveles`);

const QUE_ES: Readonly<Record<Manera, Readonly<Record<ComoAcaba, string>>>> = {
  codigo: {
    bien: 'En cada nivel se llama, se mira si ha ido bien y se sigue.',
    mal: 'Cada nivel mira lo que ha devuelto el de abajo y lo devuelve él también.',
  },
  excepcion: {
    bien: 'Se llama y se sigue. Ningún nivel pregunta nada.',
    mal: 'Se pide sitio para el objeto y se sube dos veces por la pila, leyendo en cada nivel la tabla de su función.',
  },
};
const NOMBRES: Readonly<Record<Manera, string>> = { codigo: 'Con códigos', excepcion: 'Con excepciones' };
const MANERAS = ['codigo', 'excepcion'] as const;
const ACABAN = ['bien', 'mal'] as const;

function examinarLlamada({ niveles }: Estado, manera: Manera, como: ComoAcaba): PiezaViva {
  const { fijo, porNivel } = RECTAS[manera][como];
  return {
    id: `${manera}/${como}`,
    padre: manera,
    nombre: como === 'bien' ? 'Una llamada que va bien' : 'Una llamada que falla',
    valor: `${numeroEscrito(instrucciones(manera, como, niveles))} instrucciones`,
    explicacion: `${QUE_ES[manera][como]} Son ${numeroEscrito(fijo)} instrucciones y ${numeroEscrito(porNivel)} más por cada nivel, y hay ${nivelesDe(niveles)}.`,
    partes: [],
    relaciones: [],
  };
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  if (id === 'ventaja') {
    const queda = ventaja(estado);
    return {
      id,
      padre: null,
      nombre: 'Lo que lleva ahorrado la excepción',
      valor: `${numeroEscrito(queda)} instrucciones`,
      explicacion: `Sube ${seAhorra(estado.niveles)} con cada llamada que va bien y baja ${numeroEscrito(cuestaDeMas(estado.niveles))} con cada una que falla. Un fallo se paga con ${numeroEscrito(quePagan(estado.niveles))} llamadas buenas.`,
      partes: [],
      relaciones: [],
    };
  }
  for (const manera of MANERAS) {
    if (id === manera) {
      const { bien, mal } = cuantas(estado);
      return {
        id,
        padre: null,
        nombre: NOMBRES[manera],
        valor: `${numeroEscrito(gastadas(estado, manera))} instrucciones`,
        explicacion: `Lo que han ejecutado entre todas las llamadas. Han ido bien ${numeroEscrito(bien)}, y mal, ${numeroEscrito(mal)}.`,
        partes: ACABAN.map((como) => `${manera}/${como}`),
        relaciones: [
          {
            tipo: 'alimenta',
            hacia: 'ventaja',
            explicacion: 'La diferencia entre las dos cuentas es lo que se ahorra una de ellas.',
          },
        ],
      };
    }
    for (const como of ACABAN) if (id === `${manera}/${como}`) return examinarLlamada(estado, manera, como);
  }
  return null;
}

const invariantes: readonly Invariante<Estado>[] = [
  {
    nombre: 'con bastantes llamadas buenas por cada una que falla, la excepción no sale perdiendo',
    seCumple: (estado) => {
      const { bien, mal } = cuantas(estado);
      return bien < mal * quePagan(estado.niveles) || ventaja(estado) >= 0;
    },
  },
];

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: ID,
  iniciar: (configuracion) => ({ ...configuracion, tandas: [] }),
  reducir,
  siguiente: () => ({ tipo: 'seguir' }),
  describir: ({ tipo }) => (tipo === 'seguir' ? 'Cien llamadas más' : 'Que falle la siguiente'),
  narrar,
  piezas: () => ['codigo', 'excepcion', 'ventaja'],
  examinar,
  invariantes,
};

const ficha: FichaDeMesa = {
  id: ID,
  titulo: 'Lo que cuesta lanzar',
  resumen:
    'Dos programas que avisan de un fallo de distinta manera, y las instrucciones que ejecuta cada uno.',
  representa: [
    'Las instrucciones de cada llamada, contadas con `cachegrind` en un programa compilado con GCC 15.2 y `-O2`.',
    'Que cada nivel cuesta siempre lo mismo. Está comprobado de 1 a 16.',
  ],
  omite: [
    'Cuánto tarda. Al lanzar se leen tablas que quizá no estén en la caché, y eso no se ve contando instrucciones.',
    '`std::expected`. Va a la par de los códigos, con una instrucción menos si todo va bien y otra de más si falla.',
    'Los destructores. Aquí no hay ninguno que ejecutar al subir.',
  ],
  fuentes: [
    { recurso: '07-spec-2006-iso-tr18015', lugar: '§5.4.1, pp. 34 a 41' },
    { recurso: '07-paper-1989-koenig-stroustrup-exceptions', lugar: 'p. 25' },
  ],
};

/** Menos de un uno por ciento de lo que han gastado. */
const casiEmpatan = (estado: Estado): boolean => Math.abs(ventaja(estado)) < gastadas(estado, 'codigo') / 100;

const escenarios: Mesa<Configuracion, Estado, Accion, Suceso>['escenarios'] = [
  {
    id: 'una-de-cada-mil',
    titulo: 'Una de cada mil',
    invitacion:
      'La función que puede fallar está cuatro llamadas más abajo. Cada paso son cien llamadas. Mira qué pasa con la raya cuando falla una.',
    configuracion: { niveles: 4, fallaCada: 1000 },
    horizonte: 44,
    fotogramas: [0, 9, 10, 44],
    prediccion: {
      pregunta: '¿Quién ejecuta menos instrucciones, si falla una de cada mil?',
      opciones: [
        'Las excepciones, con mucha diferencia',
        'Los códigos, con mucha diferencia',
        'Casi empatan',
      ],
      segun: 'esta-historia',
      hastaElHorizonte: true,
      correcta: ([{ estado }]) => {
        if (casiEmpatan(estado)) return 2;
        return ventaja(estado) > 0 ? 0 : 1;
      },
      explicacion: ([{ estado }]) =>
        `La excepción se ahorra ${seAhorra(estado.niveles)} instrucciones en cada llamada que va bien, y una que falla le cuesta ${numeroEscrito(cuestaDeMas(estado.niveles))}. Para pagarla hacen falta ${numeroEscrito(quePagan(estado.niveles))} buenas. Con una de cada mil se queda muy cerca.`,
    },
  },
  {
    id: 'cerca-y-lejos',
    titulo: 'Un fallo de cerca y otro de lejos',
    invitacion:
      'Falla una de cada mil en los dos lados. A la izquierda, la función está a un nivel. A la derecha, a dieciséis.',
    configuracion: { niveles: 1, fallaCada: 1000 },
    comparar: { rotulos: ['A un nivel', 'A dieciséis'], configuracion: { niveles: 16, fallaCada: 1000 } },
    horizonte: 40,
    fotogramas: [10, 40],
    prediccion: {
      pregunta: '¿Dónde sale a cuenta usar excepciones?',
      opciones: ['Solo si el fallo está cerca', 'Solo si está lejos', 'En los dos sitios', 'En ninguno'],
      segun: 'las-dos-historias',
      hastaElHorizonte: true,
      correcta: ([cerca, lejos]) => {
        const [deCerca, deLejos] = [ventaja(cerca.estado) > 0, ventaja(lejos.estado) > 0];
        if (deCerca) return deLejos ? 2 : 0;
        return deLejos ? 1 : 3;
      },
      explicacion: ([{ estado: cerca }, { estado: lejos }]) =>
        `Lanzar desde más lejos cuesta más, ${numeroEscrito(cuestaDeMas(lejos.niveles))} instrucciones en vez de ${numeroEscrito(cuestaDeMas(cerca.niveles))}. Pero los códigos preguntan en cada nivel aunque todo vaya bien, y la excepción se ahorra ${seAhorra(lejos.niveles)} por llamada en vez de ${seAhorra(cerca.niveles)}.`,
    },
  },
  {
    id: 'libre',
    titulo: 'Tus fallos',
    invitacion:
      'Elige cada cuánto falla y a cuántos niveles. También puedes hacer que falle una cuando quieras.',
    configuracion: { niveles: 8, fallaCada: 0 },
    horizonte: 60,
    fotogramas: [0, 20],
  },
];

export const costeDeLanzar: Mesa<Configuracion, Estado, Accion, Suceso> = { ficha, motor, escenarios };

export default registrar(costeDeLanzar);
