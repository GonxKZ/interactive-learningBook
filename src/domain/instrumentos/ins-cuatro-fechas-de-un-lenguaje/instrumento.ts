import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { LENGUAJES, esFechada } from './lenguajes.ts';
import { TODOS, cruces, motor } from './motor.ts';
import type { Lenguaje } from './lenguajes.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const CON_NORMA = ['c', 'scheme', 'cpp', 'javascript'] as const;
const PAREJAS = [
  'Ninguna. Salen en el mismo orden',
  'Una, la de C++ con JavaScript',
  'Dos, las de C++ con Scheme y con JavaScript',
  'Todas. Salen al revés',
] as const;

/** Los años que pasan entre que se empieza y tiene norma, cuando constan las dos fechas. */
function tardanza({ marcas: { invencion, norma } }: Lenguaje): number {
  return esFechada(invencion) && esFechada(norma) ? norma.ano - invencion.ano : 0;
}

export const mesaDeLasFechas: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-cuatro-fechas-de-un-lenguaje',
    titulo: 'Cuatro fechas por lenguaje',
    resumen:
      'Doce lenguajes, cada uno en una ficha con sus cuatro fechas y el documento del que sale cada una. Se ordenan por la que elijas y se cuentan las parejas que se dan la vuelta.',
    representa: [
      'Que un lenguaje no tiene una fecha, y que el orden cambia según la que se mire.',
      'Que faltan fechas, y que una que falta no se rellena. Puede faltar porque no existe o porque no se sabe.',
    ],
    omite: [
      'La cuarta fecha no mide lo mismo en todos. En unos es una venta, en otros una encuesta y en otros el día en que se pudo descargar.',
      'De Java y de Rust no se sabe cuándo empezaron a funcionar, solo cuándo ya lo hacían. Se ordenan por esa fecha.',
      'Lo que ha pasado después de cada fecha. Un lenguaje con norma de 1989 ha tenido más.',
    ],
    fuentes: [
      { recurso: '05-1993-stroustrup-hopl2-history-of-cpp-1979-1991', lugar: 'pp. 1, 4 y 36' },
      { recurso: '05-1993-ritchie-hopl2-development-of-c-language-pdf', lugar: 'pp. 6, 9 y 10' },
      {
        recurso: '05-2020-wirfsbrock-eich-hopl4-javascript-first-20-years',
        lugar: 'pp. 5, 9 y 10, y apéndice E.1, p. 136',
      },
      { recurso: '05-2009-vanrossum-personal-history-cwi', lugar: 'desde «With the naming issue settled»' },
      { recurso: '05-2010-hoare-project-servo-rust-intro-talk', lugar: 'p. 2 e «Implementation status»' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'inventar-o-normalizar',
      titulo: 'Los cuatro que tienen norma',
      invitacion:
        'De los doce, solo de cuatro se sabe la fecha de su primera norma. Primero se ordenan por cuándo se empezaron y después por cuándo la tuvieron.',
      configuracion: { lenguajes: CON_NORMA, guion: ['invencion', 'norma'] },
      horizonte: 8,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Cuántas parejas se dan la vuelta al pasar de una fecha a la otra?',
        opciones: PAREJAS,
        correcta: ([{ estado }]) => {
          const cuantas = cruces(estado.orden, 'invencion', 'norma').length;
          return Math.min(cuantas, 3);
        },
        explicacion: ([{ estado }]) => {
          const parejas = cruces(estado.orden, 'invencion', 'norma').map(([a, b]) => {
            const [lento, rapido] = [LENGUAJES[a], LENGUAJES[b]].toSorted(
              (x, y) => tardanza(y) - tardanza(x),
            );
            return lento === undefined || rapido === undefined
              ? ''
              : `${lento.nombre} tardó ${tardanza(lento)} años en tener norma y ${rapido.nombre}, ${tardanza(rapido)}. ${rapido.nombre} se empezó después y la tuvo antes.`;
          });
          return parejas.join(' ') || 'Los cuatro salen en el mismo orden.';
        },
      },
      fotogramas: [0, 1, 2],
    },
    {
      id: 'los-doce',
      titulo: 'Los doce, por las cuatro fechas',
      invitacion:
        'Mira cuántas fichas se van quedando debajo, sin fecha, y si es porque no existe o porque no se sabe. Toca una ficha para ver de qué documento sale cada una.',
      configuracion: { lenguajes: TODOS, guion: ['invencion', 'primera', 'norma', 'adopcion'] },
      horizonte: 20,
      fotogramas: [0, 1, 2, 3, 4],
    },
  ],
};

export default registrar(mesaDeLasFechas);
