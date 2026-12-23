import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { DECISIONES, TODAS } from './disenos.ts';
import type { Criterio } from './disenos.ts';
import { contar, enumerar, motor, resolver } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const LA_SEGURIDAD_PRIMERO: readonly Criterio[] = [
  'seguridad',
  'sencillez',
  'legibilidad',
  'codigo',
  'crecer',
  'comodidad',
  'implementacion',
];

const EL_DE_C: readonly Criterio[] = [
  'implementacion',
  'codigo',
  'sencillez',
  'crecer',
  'seguridad',
  'comodidad',
  'legibilidad',
];

const PESAR_TODAS: readonly Accion[] = TODAS.map((cual) => ({ tipo: 'pesa', cual }));
const SUBE_LA_SEGURIDAD: Accion = { tipo: 'sube', criterio: 'seguridad' };

const enMinuscula = (texto: string): string => `${texto.charAt(0).toLowerCase()}${texto.slice(1)}`;

/** Lo que sale distinto en la historia respecto a como estaba con el orden de C. */
const cambiadas = ({ orden }: Estado): readonly string[] =>
  TODAS.filter((cual) => resolver(orden, cual).sale !== resolver(EL_DE_C, cual).sale).map((cual) =>
    enMinuscula(DECISIONES[cual].nombre),
  );

export const mesaDeLaBalanza: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-balanza-de-disenos',
    titulo: 'La balanza de los diseños',
    resumen:
      'Siete criterios para juzgar un lenguaje, que se ponen en orden, y siete decisiones en las que dos de ellos piden cosas distintas. Según quién esté más arriba sale un diseño, y se puede poner al lado de C, de Pascal, de Java y de Python.',
    representa: [
      'Que en cada una de estas decisiones, lo que ayuda a un criterio estorba a otro.',
      'Que el mismo conjunto de criterios da lenguajes distintos según lo que se ponga primero.',
    ],
    omite: [
      'Los motivos que tuvo cada diseñador. Que un orden dé las decisiones de C no quiere decir que Ritchie lo tuviera en la cabeza.',
      'Que los criterios no se obedecen a rajatabla. Se suele aceptar perder un poco de uno para ganar mucho de otro, y aquí manda por entero el que está más arriba.',
      'Las salidas que evitan elegir, como la de C, que pone el tamaño en el tipo del array y lo pierde al pasarlo a una función. Se cuentan aparte.',
      'Que en Pascal quedaba un agujero por el que saltarse los tipos, el de los registros con variantes.',
      'Que en C una lectura interrumpida se puede repetir sola si el programa lo pide antes, con `SA_RESTART`.',
    ],
    fuentes: [
      { recurso: '05-1973-hoare-hints-on-programming-language-design', lugar: 'pp. 3 a 9' },
      { recurso: '05-1981-kernighan-why-pascal-is-not-my-favorite-language', lugar: '§2.1, §2.6 y §6' },
      { recurso: '05-1991-gabriel-worse-is-better', lugar: '§2.1' },
      { recurso: '05-1998-steele-growing-a-language', lugar: 'pp. 6, 7, 10 y 11' },
      { recurso: '05-2005-wirth-good-ideas-through-the-looking-glass', lugar: '§4.1, p. 12, y p. 19' },
      { recurso: '05-2012-pike-go-at-google-language-design', lugar: '§4' },
      { recurso: '05-1996-gosling-mcgilton-java-wp-02-simple-familiar', lugar: '§2.1.5 y §2.2.7' },
      { recurso: '05-2009-vanrossum-history-of-python-introduction', lugar: '«A Bird’s Eye View of Python»' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'la-seguridad-primero',
      titulo: 'Con la seguridad en el primer puesto',
      invitacion:
        'Los criterios están puestos como podría haberlos puesto alguien que hubiera leído a Hoare. Se toman las siete decisiones y se compara lo que sale con C y con Pascal.',
      configuracion: {
        orden: LA_SEGURIDAD_PRIMERO,
        guion: [...PESAR_TODAS, { tipo: 'compara', con: 'c' }, { tipo: 'compara', con: 'pascal' }],
      },
      horizonte: 24,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿En cuántas de las siete decisiones coincidirá C con lo que va a salir?',
        opciones: ['En ninguna', 'En dos', 'En cuatro', 'En las siete'],
        correcta: ([{ estado }]) => {
          const iguales = contar(estado.resueltas, 'c').iguales.length;
          return [0, 2, 4, 7].indexOf(iguales);
        },
        explicacion: ([{ estado }]) => {
          const { iguales, distintas } = contar(estado.resueltas, 'c');
          const nombres = iguales.map((cual) => enMinuscula(DECISIONES[cual].nombre));
          const con = contar(estado.resueltas, 'pascal');
          return `Coincide en ${iguales.length}, ${enumerar(nombres)}, y se separa en ${distintas.length}. Con Pascal coincide en ${con.iguales.length} de ${con.iguales.length + con.distintas.length}.`;
        },
      },
      fotogramas: [0, 1, 4, 7, 8, 9],
    },
    {
      id: 'sube-la-seguridad',
      titulo: 'Un C cada vez más seguro',
      invitacion:
        'Con este orden sale lo que decidió C, y la seguridad está en el quinto puesto. Solo queda aparte el tamaño de un array, en el que C no toma ninguna de las dos salidas. Luego se la va subiendo de uno en uno hasta el primero.',
      configuracion: {
        orden: EL_DE_C,
        guion: [
          ...PESAR_TODAS,
          { tipo: 'compara', con: 'c' },
          SUBE_LA_SEGURIDAD,
          SUBE_LA_SEGURIDAD,
          SUBE_LA_SEGURIDAD,
          SUBE_LA_SEGURIDAD,
        ],
      },
      horizonte: 28,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Cuántas de las siete decisiones cambian cuando llega arriba del todo?',
        opciones: ['Una', 'Tres', 'Cinco', 'Las siete'],
        correcta: ([{ estado }]) => [1, 3, 5, 7].indexOf(cambiadas(estado).length),
        explicacion: ([{ estado }]) => {
          const lista = cambiadas(estado);
          return `Cambian ${lista.length}, ${enumerar(lista)}. En las otras, o ya ganaba la seguridad o no le va nada en ello, y da igual lo arriba que esté.`;
        },
      },
      fotogramas: [0, 7, 8, 9, 11, 12],
    },
    {
      id: 'buscar-python',
      titulo: 'Un orden que dé Python',
      invitacion:
        'Se parte del mismo orden que en la primera historia, y Python se separa en unas cuantas. Sube los criterios que haga falta hasta que coincida en todas.',
      configuracion: {
        orden: LA_SEGURIDAD_PRIMERO,
        guion: [...PESAR_TODAS, { tipo: 'compara', con: 'python' }],
      },
      horizonte: 40,
      fotogramas: [0, 7, 8],
    },
  ],
};

export default registrar(mesaDeLaBalanza);
