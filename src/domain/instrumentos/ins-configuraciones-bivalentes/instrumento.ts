/** Un consenso entre tres máquinas, y una red que elige qué mensajes llegan a tiempo. */
import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa, Motor } from '#dominio/laboratorios/nucleo/motor.ts';
import { alternativas, iniciar, loDecidido, loQueCabe, mitadesHechas, reducir, siguiente } from './estado.ts';
import type { Accion, Configuracion, Estado, Suceso } from './estado.ts';
import { describir, narrar } from './narracion.ts';
import { examinar, piezas } from './piezas.ts';
import { MAQUINAS } from './ronda.ts';

const loQueDeciden = (estado: Estado): readonly number[] =>
  MAQUINAS.flatMap((maquina) => loDecidido(estado, maquina) ?? []);

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-configuraciones-bivalentes',
  iniciar,
  reducir,
  siguiente,
  alternativas,
  reloj: {
    momento: mitadesHechas,
    describir: (mitades) =>
      mitades === 0
        ? 'antes de empezar'
        : `${mitades % 2 === 1 ? 'primera' : 'segunda'} mitad de la ronda ${Math.ceil(mitades / 2)}`,
  },
  describir,
  narrar,
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'nunca se deciden cosas distintas',
      seCumple: (estado) => new Set(loQueDeciden(estado)).size <= 1,
    },
    {
      nombre: 'lo que se decide es lo único que cabía',
      seCumple: (estado) => {
        const [decidido] = loQueDeciden(estado);
        return decidido === undefined || loQueCabe(estado).join() === String(decidido);
      },
    },
    {
      nombre: 'siempre cabe decidir algo',
      seCumple: (estado) => loQueCabe(estado).length > 0,
    },
  ],
};

const EMPATE: Configuracion = { valores: [0, 1, 1], muerta: null, red: 'adversaria', puedeMorir: false };

export const mesaDeLasBivalentes: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-configuraciones-bivalentes',
    titulo: '¿Cuánto se puede alargar la duda?',
    resumen:
      'Tres máquinas eligen entre 0 y 1 por rondas. La red decide a quién oye cada una antes de que se le acabe el plazo, y tú puedes ser la red.',
    representa: [
      'El protocolo por rondas del capítulo, con las mismas dos mitades y el mismo desempate.',
      'Un mensaje que llega después del plazo no cuenta. Para la máquina que lo esperaba es igual que si no hubiera salido.',
      'Lo que todavía se puede decidir se calcula recorriendo todos los retrasos posibles, y también que se muera una.',
      'Mientras caben las dos decisiones no ha decidido nadie.',
    ],
    omite: [
      'Las tres mitades de ronda van a la vez y cada máquina lleva su reloj. Aquí se elige una después de otra, y el resultado es el mismo.',
      'Una máquina se puede morir en cualquier momento. Aquí solo al empezar una ronda, que es donde cambia algo.',
      'El teorema vale para cualquier protocolo sin azar. Esto enseña que en uno la red gana siempre que quiere.',
    ],
    fuentes: [
      { recurso: '16_pap_1985_fischer_lynch_paterson_impossibility_consensus_flp', lugar: 'pp. 2-6' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'tres-maquinas',
      titulo: 'Una red que no deja decidir',
      invitacion:
        'La red retrasa los mensajes para que sigan cabiendo las dos decisiones. En cada paso puedes elegir tú a quién oye la máquina que toca, y ver si la duda aguanta.',
      configuracion: EMPATE,
      horizonte: 24,
      fotogramas: [0, 3, 6, 12, 24],
      prediccion: {
        pregunta: '¿Cuántas máquinas han decidido al acabar la cuarta ronda, si no se muere ninguna?',
        opciones: ['Las tres', 'Dos', 'Ninguna'],
        hastaElHorizonte: true,
        segun: 'esta-historia',
        correcta: ([{ estado }]) => {
          const cuantas = loQueDeciden(estado).length;
          return cuantas === 0 ? 2 : cuantas === 3 ? 0 : 1;
        },
        explicacion: ([{ estado }]) =>
          `${loQueDeciden(estado).length === 0 ? 'Ninguna' : loQueDeciden(estado).length}. En la tercera ronda están igual que en la primera, así que la red puede repetir lo mismo todas las veces que quiera. Todos los mensajes acaban llegando, pero los que harían falta llegan después del plazo.`,
      },
    },
    {
      id: 'haz-de-red',
      titulo: 'Haz de red',
      invitacion:
        'Empiezan con 0, 1 y 1. Elige a quién oye cada una y consigue que no decida ninguna en diez rondas. Desde la tercera, si no eliges se repite lo que hiciste dos antes. También puedes matar a una.',
      configuracion: { ...EMPATE, red: 'buena', puedeMorir: true },
      horizonte: 72,
      fotogramas: [0, 3, 6],
    },
    {
      id: 'con-una-muerta',
      titulo: 'Con una menos se decide antes',
      invitacion:
        'La misma red y las mismas ganas de que no se decida nada. En una de las historias, C está muerta desde el principio.',
      configuracion: EMPATE,
      horizonte: 24,
      fotogramas: [0, 6, 12, 24],
      comparar: {
        rotulos: ['Las tres vivas', 'C está muerta'],
        configuracion: { ...EMPATE, muerta: 2 },
      },
      prediccion: {
        pregunta: '¿En cuál de las dos se decide algo en las cuatro primeras rondas?',
        opciones: ['En ninguna', 'Solo con las tres vivas', 'Solo con C muerta'],
        hastaElHorizonte: true,
        segun: 'las-dos-historias',
        correcta: ([{ estado: tres }, { estado: dos }]) => {
          if (loQueDeciden(tres).length > 0) return 1;
          return loQueDeciden(dos).length > 0 ? 2 : 0;
        },
        explicacion: ([, { estado: dos }]) =>
          `Con C muerta deciden ${loQueDeciden(dos)[0] ?? 0} en la ronda ${dos.numero}. Las dos que quedan solo se pueden oír entre ellas, y la red ya no tiene nada que elegir. Para alargar la duda necesita que cada una oiga cosas distintas.`,
      },
    },
    {
      id: 'libre',
      titulo: 'Tus tres máquinas',
      invitacion:
        'Cambia con qué empieza cada una y si la red es buena o mala. Con tres valores iguales no hay nada que alargar.',
      configuracion: { ...EMPATE, puedeMorir: true },
      horizonte: 72,
      fotogramas: [0, 6, 12],
    },
  ],
};

export default registrar(mesaDeLasBivalentes);
