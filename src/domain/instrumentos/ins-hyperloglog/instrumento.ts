import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { loQueDice, motor, porCiento } from './motor.ts';
import type { Accion, Suceso } from './motor.ts';
import { errorTipico } from './registros.ts';
import { losDosDias, registrosDe, tipicoDe } from './visitas.ts';
import type { Configuracion, Estado } from './visitas.ts';

const APUNTADO = [10, 600, 10_000] as const;
const CUANTO_MENOS = ['Más o menos la mitad', 'Unas cuatro veces menos', 'Casi lo mismo'] as const;
const SALE = [
  'Lo mismo que uno que los hubiera visto a todos',
  'Algo parecido, con algún registro distinto',
  'De más, porque los que repiten cuentan dos veces',
] as const;

const mediaDe = (estado: Estado): number => {
  const registros = registrosDe(estado);
  return registros.reduce((suma, apunta) => suma + apunta, 0) / registros.length;
};

export const mesaDeRegistros: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-hyperloglog',
    titulo: 'Contar distintos sin apuntarlos',
    resumen:
      'Pasan visitantes por un HyperLogLog de dieciséis registros. Se ve lo que apunta cada uno, cuánto se equivoca la cuenta y cómo se juntan dos.',
    representa: [
      'A qué registro va cada hash y qué se apunta, con los que vuelven y los que no cambian nada.',
      'Cuánto se aparta la estimación en veinte grupos iguales, con dieciséis registros y con sesenta y cuatro.',
      'Lo que queda al juntar dos con el mayor de cada registro.',
    ],
    omite: [
      'Los visitantes son números, y su hash tiene 32 bits. En el programa del capítulo son 64.',
      'Dieciséis registros son muy pocos, para que se vean. Con miles se equivoca un uno o un dos por ciento.',
      'Dónde se guardan. En cada registro bastan cinco o seis bits.',
    ],
    fuentes: [{ recurso: 'flajolet-2007-hyperloglog', lugar: '§1, pp. 2-4, y §4, pp. 13-15' }],
  },
  motor,
  escenarios: [
    {
      id: 'pasan',
      titulo: 'Lo que apunta cada registro',
      invitacion:
        'Los primeros pasan de uno en uno, y uno de ellos vuelve. Después entran de golpe, hasta diez mil.',
      configuracion: { modo: 'pasan', bits: 4 },
      horizonte: 14,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Qué número habrá en cada registro, más o menos, cuando hayan pasado diez mil?',
        opciones: ['Unos diez', 'Unos seiscientos', 'Diez mil'],
        correcta: ([{ estado }]) => {
          const media = mediaDe(estado);
          const cerca = APUNTADO.map((cuanto) => Math.abs(Math.log(media / cuanto)));
          return cerca.indexOf(Math.min(...cerca));
        },
        explicacion: ([{ estado }]) =>
          `Acaban entre ${String(Math.min(...registrosDe(estado)))} y ${String(Math.max(...registrosDe(estado)))}. A cada uno le tocan más o menos 625 visitantes, y la racha de ceros más larga de 625 hashes anda por nueve o diez. Para que un registro suba uno más tiene que pasar, más o menos, el doble de gente.`,
      },
      fotogramas: [1, 5, 12],
    },
    {
      id: 'veinte-grupos',
      titulo: 'Veinte cuentas, con pocos registros y con más',
      invitacion:
        'Pasan veinte grupos de diez mil personas, y con cada uno se empieza de cero. El segundo aparato tiene cuatro veces más registros.',
      configuracion: { modo: 'grupos', bits: 4 },
      comparar: { rotulos: ['Con 16', 'Con 64'], configuracion: { modo: 'grupos', bits: 6 } },
      horizonte: 22,
      prediccion: {
        segun: 'las-dos-historias',
        pregunta: '¿Cuánto se equivoca el de 64, comparado con el de 16?',
        opciones: CUANTO_MENOS,
        correcta: ([pocos, muchos]) => {
          const veces = tipicoDe(pocos.estado) / tipicoDe(muchos.estado);
          return veces > 3 ? 1 : veces > 1.4 ? 0 : 2;
        },
        explicacion: ([pocos, muchos]) =>
          `En estos veinte grupos, el error típico sale de un ${porCiento(tipicoDe(pocos.estado))} con 16 registros y de un ${porCiento(tipicoDe(muchos.estado))} con 64. La fórmula da un ${porCiento(errorTipico(16))} y un ${porCiento(errorTipico(64))}. Baja con la raíz de los registros, y la raíz de cuatro es dos.`,
      },
      fotogramas: [1, 8, 20],
    },
    {
      id: 'dos-dias',
      titulo: 'Juntar dos días',
      invitacion:
        'El lunes vinieron mil personas y el martes otras mil, y doscientas vinieron los dos días. En cada registro se queda el mayor de los dos.',
      configuracion: { modo: 'dias', bits: 4 },
      horizonte: 6,
      prediccion: {
        segun: 'esta-historia',
        pregunta: '¿Qué sale al juntarlos?',
        opciones: SALE,
        correcta: ([{ estado }]) => {
          const { lunes, martes, todos } = losDosDias(estado);
          const juntos = loQueDice(registrosDe(estado));
          if (juntos === loQueDice(todos)) return 0;
          return juntos >= loQueDice(lunes) + loQueDice(martes) ? 2 : 1;
        },
        explicacion: ([{ estado }]) => {
          const { lunes, martes } = losDosDias(estado);
          return `Los dieciséis registros son los mismos, y los dos aparatos dicen ${numeroEscrito(loQueDice(registrosDe(estado)))}. Al que repite le toca el mismo registro y trae los mismos ceros los dos días, así que da igual contarlo una vez o dos. Sumando lo que dice cada día saldrían ${numeroEscrito(loQueDice(lunes) + loQueDice(martes))}.`;
        },
      },
      fotogramas: [0, 2, 5],
    },
  ],
};

export default registrar(mesaDeRegistros);
