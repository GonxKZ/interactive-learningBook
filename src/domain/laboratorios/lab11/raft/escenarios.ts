/** Escenas de la mesa `lab11/raft`, para `raft` y los capítulos que hablan de ponerse de acuerdo. */
import { COMPLETO, UN_LIDER, invariantesDeRaft } from './invariantes.ts';
import type { Escenario } from '#dominio/laboratorios/nucleo/motor.ts';
import { cuantos, numero } from '../comun/texto.ts';
import type { AccionDeRaft, Disco } from './acciones.ts';
import { buscarServidor, continua, encendidos, leer, lideres } from './estado.ts';
import type { Condicionado, ConfiguracionDeRaft, EstadoDeRaft, Partida, Previsto } from './estado.ts';
import { nombre, nombres } from './narracion.ts';
import { GRUPO, ultimaPosicion } from './reglas.ts';
import type { IdServidor, Regla } from './reglas.ts';

type EscenaDeRaft = Escenario<ConfiguracionDeRaft, EstadoDeRaft, AccionDeRaft>;

const TRES: readonly IdServidor[] = ['s1', 's2', 's3'];

/** Los plazos son los que recomienda el artículo; el latido, la mitad del plazo más corto, como en sus medidas. */
const conReloj: Condicionado = {
  grano: 'reloj',
  semilla: 5,
  plazo: { minimo: 150, maximo: 300 },
  latido: 75,
  viaje: { minimo: 4, maximo: 10 },
  perdida: 0,
  quitadas: [],
  topes: { mandato: 0, ordenes: 0, reinicios: 0 },
  alcance: 'todos',
};

const porRondas: Condicionado = { ...conReloj, grano: 'ronda' };

const partida = (
  id: IdServidor,
  mandato: number,
  registro: readonly number[],
  voto: IdServidor | null = null,
): Partida => ({ id, mandato, voto, registro, lider: false });

const alFrente = (id: IdServidor, mandato: number, registro: readonly number[]): Partida => ({
  id,
  mandato,
  voto: id,
  registro,
  lider: true,
});

/** S1 manda en el mandato 1 y todos tienen ya la primera orden. */
const mandaS1 = (
  grupo: readonly IdServidor[] = GRUPO,
): Pick<ConfiguracionDeRaft, 'servidores' | 'confirmadas'> => ({
  servidores: grupo.map((id) => (id === 's1' ? alFrente(id, 1, [1]) : partida(id, 1, [1], 's1'))),
  confirmadas: 1,
});

const a = (en: number, accion: AccionDeRaft): Previsto => ({ en, accion });
/** Sin reloj, lo previsto solo tiene un orden. */
const enOrden = (...acciones: readonly AccionDeRaft[]): readonly Previsto[] =>
  acciones.map((accion) => a(0, accion));

const apagar = (servidor: IdServidor): AccionDeRaft => ({ tipo: 'apagar', servidor });
const encender = (servidor: IdServidor): AccionDeRaft => ({ tipo: 'encender', servidor, disco: 'intacto' });
const pedir = (servidor: IdServidor): AccionDeRaft => ({ tipo: 'pedir', servidor });
const adelantar = (servidor: IdServidor): AccionDeRaft => ({ tipo: 'adelantar', servidor });
const copiar = (de: IdServidor, hacia: IdServidor): AccionDeRaft => ({ tipo: 'copiar', de, a: hacia });
const convocar = (servidor: IdServidor, ...alcanza: readonly IdServidor[]): AccionDeRaft => ({
  tipo: 'convocar',
  servidor,
  alcanza,
});

const SE_APAGA = 100;

const seCaeElLider: EscenaDeRaft = {
  id: 'se-cae-el-lider',
  titulo: 'Se cae el líder',
  invitacion:
    'S1 manda y los demás lo saben porque les llega su latido. En el milisegundo 100 se apaga sin avisar a nadie. Mira de quién es el plazo que vence antes.',
  configuracion: { ...conReloj, ...mandaS1(), guion: [a(SE_APAGA, apagar('s1'))] },
  horizonte: 9,
  fotogramas: [0, 2, 3, 9],
  prediccion: {
    pregunta: '¿Cuánto tiempo pasa el grupo sin nadie que mande?',
    opciones: ['Menos de 50 ms', 'Unas décimas de segundo', 'Varios segundos'],
    segun: 'esta-historia',
    hastaElHorizonte: true,
    correcta: ([{ estado }]) => {
      const sinNadie = estado.ahora - SE_APAGA;
      if (lideres(estado).length === 0 || sinNadie > 1000) return 2;
      return sinNadie < 50 ? 0 : 1;
    },
    explicacion: ([{ estado }]) =>
      `${numero(estado.ahora - SE_APAGA)} ms después, ${nombres(lideres(estado).map(({ id }) => id))} ya es el líder. Casi todo ese tiempo se va en esperar: nadie sabe que S1 se ha apagado, solo notan que falta el latido, y cada uno aguanta entre 150 y 300 ms antes de presentarse. La votación en sí es una ida y una vuelta.`,
  },
};

const unaOrden: EscenaDeRaft = {
  id: 'una-orden',
  titulo: 'Una orden llega a todos',
  invitacion:
    'Un cliente le pide algo a S1. Sigue a la letra B hasta que se encienda en el letrero de los cinco, y fíjate en cuándo contesta S1.',
  configuracion: { ...conReloj, ...mandaS1(), guion: [a(20, pedir('s1'))] },
  horizonte: 8,
  fotogramas: [0, 2, 6, 8],
  prediccion: {
    pregunta: '¿A qué espera S1 para decirle al cliente que su orden está confirmada?',
    opciones: [
      'A nada: la apunta en su disco y contesta',
      'A saber que la tienen tres de los cinco',
      'A saber que la tienen los cinco',
    ],
    segun: 'esta-historia',
    hastaElHorizonte: true,
    correcta: ([{ estado }]) => {
      const sabe = cuantosSabeQueLaTienen(estado, 's1');
      if (sabe <= 1) return 0;
      return sabe === estado.servidores.length ? 2 : 1;
    },
    explicacion: ([{ estado }]) =>
      `S1 contesta cuando sabe que la tienen ${cuantosSabeQueLaTienen(estado, 's1')} servidores, contándose él. Con la mayoría basta, porque cualquier otra mayoría que elija a otro líder tendrá dentro a alguno de ellos. Los letreros de los demás todavía no la enseñan: se enterarán con el próximo latido.`,
  },
};

/** Cuántos tienen la última entrada de un líder, hasta donde él sabe. */
function cuantosSabeQueLaTienen(estado: EstadoDeRaft, id: IdServidor): number {
  const lider = buscarServidor(estado, id);
  if (lider === undefined) return 0;
  return 1 + lider.cuentas.filter(({ coincide }) => coincide === ultimaPosicion(lider)).length;
}

const dosCandidatos: EscenaDeRaft = {
  id: 'dos-candidatos',
  titulo: 'Dos candidatos a la vez',
  invitacion:
    'S3 está apagado. A S1 y a S2 se les ha acabado el plazo a la vez, y los dos piden el voto para el mandato 2. Elige tú qué mensaje llega antes.',
  configuracion: {
    ...conReloj,
    grano: 'mensaje',
    servidores: GRUPO.map((id) => partida(id, 1, [1])),
    confirmadas: 1,
    guion: [],
  },
  preparacion: [apagar('s3'), adelantar('s1'), adelantar('s2')],
  horizonte: 12,
  fotogramas: [0, 4, 8],
  prediccion: {
    pregunta: '¿Puede que el mandato 2 acabe sin que gane ninguno de los dos?',
    opciones: [
      'No, gana el primero que consiga un voto',
      'Sí, si S4 vota a uno y S5 al otro',
      'Sí, siempre: con un servidor apagado no hay quien gane',
    ],
    segun: 'todas-las-historias',
    correcta: (finales) => {
      const conLider = finales.filter(({ estado }) => lideres(estado).length > 0).length;
      if (conLider === finales.length) return 0;
      return conLider === 0 ? 2 : 1;
    },
    explicacion: (finales) => {
      const sinLider = finales.filter(({ estado }) => lideres(estado).length === 0).length;
      return `Hay ${cuantos(finales.length, 'final', 'finales')} posibles, y en ${numero(sinLider)} no gana nadie. Hacen falta tres votos de cinco, también cuando hay uno apagado, y cada servidor vota una sola vez por mandato. Si S4 y S5 no votan al mismo, los candidatos se quedan con dos cada uno. No pasa nada grave: el mandato se queda sin líder y empieza otro.`;
    },
  },
};

const losPlazosSeSortean = (minimo: number, maximo: number): ConfiguracionDeRaft => ({
  ...conReloj,
  plazo: { minimo, maximo },
  servidores: TRES.map((id) => partida(id, 0, [])),
  confirmadas: 0,
  guion: [],
});

const plazosIguales: EscenaDeRaft = {
  id: 'plazos-iguales',
  titulo: 'Todos esperan lo mismo',
  invitacion:
    'Tres servidores recién encendidos. En una historia, los tres esperan 150 ms justos antes de presentarse. En la otra, cada uno sortea su plazo entre 150 y 300. Mira cuántas elecciones hacen falta.',
  configuracion: losPlazosSeSortean(150, 150),
  comparar: { rotulos: ['Todos 150 ms', 'Entre 150 y 300 ms'], configuracion: losPlazosSeSortean(150, 300) },
  horizonte: 45,
  fotogramas: [0, 3, 15, 45],
  prediccion: {
    pregunta: '¿Qué pasa cuando los tres esperan exactamente lo mismo?',
    opciones: [
      'Gana S1, que es el primero de la lista',
      'Hay un empate y a la segunda ya gana alguien',
      'Se presentan los tres a la vez, una y otra vez, y no gana nadie',
    ],
    segun: 'las-dos-historias',
    hastaElHorizonte: true,
    correcta: ([iguales]) => {
      const ganadores = iguales.estado.historia.lideres;
      if (ganadores.length === 0) return 2;
      return ganadores.some(({ mandato }) => mandato === 1) ? 0 : 1;
    },
    explicacion: ([iguales, sorteados]) => {
      const van = Math.max(...iguales.estado.servidores.map(({ mandato }) => mandato));
      const gana = sorteados.estado.historia.lideres[0];
      return `Van ${cuantos(van, 'elección', 'elecciones')} y siguen sin líder: cada uno se vota a sí mismo y no queda nadie que decida. Con el plazo sorteado, el primero que se presenta pide el voto antes de que los otros se cansen${gana === undefined ? '' : `, y en el mandato ${gana.mandato} gana ${nombres(gana.quienes)}`}. Los autores de Raft probaron antes a poner un orden de preferencia entre los candidatos. Lo dejaron porque cada arreglo traía casos difíciles nuevos, y el sorteo se entiende mejor.`;
    },
  },
};

const PARTEN = 100;

const partidoEnDos: EscenaDeRaft = {
  id: 'partido-en-dos',
  titulo: 'La red partida en dos',
  invitacion:
    'S1 y S2 se quedan a un lado, y los otros tres al otro. Los clientes siguen pidiendo a los dos lados. Sigue a la letra B, que apunta S1, y mira qué le pasa cuando se arreglan los cables.',
  configuracion: {
    ...conReloj,
    ...mandaS1(),
    guion: [
      a(PARTEN, { tipo: 'partir', lado: ['s1', 's2'] }),
      a(PARTEN + 20, pedir('s1')),
      a(420, pedir('s4')),
      a(560, { tipo: 'reparar-todo' }),
    ],
  },
  horizonte: 36,
  fotogramas: [0, 3, 6, 23, 36],
  prediccion: {
    pregunta: '¿Qué pasa con B, que ya tienen S1 y S2, cuando se arregla la red?',
    opciones: [
      'Se queda, y se junta con lo que apuntó el otro lado',
      'Se borra, y nadie había dicho al cliente que estuviera confirmada',
      'Gana a lo del otro lado, porque se pidió antes',
    ],
    segun: 'esta-historia',
    hastaElHorizonte: true,
    correcta: ([{ estado }]) => {
      const laTienen = estado.servidores.filter(({ registro }) => registro.some(({ orden }) => orden === 1));
      if (laTienen.length === 0) return 1;
      return laTienen.some(({ registro }) => registro.some(({ orden }) => orden === 2)) ? 0 : 2;
    },
    explicacion: ([{ estado }]) =>
      `Los letreros dicen «${leer(estado.historia.confirmadas.map(({ orden }) => orden))}». Durante un rato hubo dos líderes: S1, que no sabía nada, en el mandato 1, y ${nombres(lideres(estado).map(({ id }) => id))} en el ${lideres(estado)[0]?.mandato ?? 0}. Pero S1 solo podía juntar dos copias de B y nunca la dio por confirmada. Al volver los cables ve un mandato mayor, deja de mandar y copia el registro del líder nuevo.`,
  },
};

/** La figura 7 del artículo, con el líder y sus seguidores b, d, e y f. */
const FIGURA_7: readonly Partida[] = [
  alFrente('s1', 8, [1, 1, 1, 4, 4, 5, 5, 6, 6, 6]),
  partida('s2', 8, [1, 1, 1, 4], 's1'),
  // No le votó: su última entrada es del mandato 7, y la de S1, del 6.
  partida('s3', 8, [1, 1, 1, 4, 4, 5, 5, 6, 6, 6, 7, 7]),
  partida('s4', 8, [1, 1, 1, 4, 4, 4, 4], 's1'),
  partida('s5', 8, [1, 1, 1, 2, 2, 2, 3, 3, 3, 3, 3], 's1'),
];

/** Las que S5 tiene detrás de las tres primeras, que son las únicas que comparte con S1. */
const SOBRAN_EN_S5 = (FIGURA_7[4]?.registro.length ?? 0) - 3;

const elRegistroQueSobra: EscenaDeRaft = {
  id: 'el-registro-que-sobra',
  titulo: 'Cinco registros distintos',
  invitacion:
    'S1 acaba de ganar el mandato 8 y ninguno de los otros cuatro tiene el mismo registro que él. Mira qué le contestan cuando les manda lo suyo, y cómo busca el sitio en el que coinciden.',
  configuracion: {
    ...porRondas,
    servidores: FIGURA_7,
    confirmadas: 3,
    topes: { mandato: 8, ordenes: 24, reinicios: 0 },
    guion: [],
  },
  horizonte: 40,
  fotogramas: [0, 1, 8, 9, 15, 23],
  prediccion: {
    pregunta: '¿Qué tendrá S5, que ahora tiene más entradas que S1, cuando se pongan de acuerdo?',
    opciones: [
      'Las suyas, y detrás las que le faltaban de S1',
      'Lo mismo que S1: lo que no encaja se borra',
      'Las tres primeras, que son las que tenían en común',
    ],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const [s1, s5] = [buscarServidor(estado, 's1'), buscarServidor(estado, 's5')];
      if (s1 === undefined || s5 === undefined) return 2;
      if (s5.registro.length === s1.registro.length && continua(s1.registro, s5.registro)) return 1;
      return s5.registro.length > s1.registro.length ? 0 : 2;
    },
    explicacion: ([{ estado }]) =>
      `Los cinco acaban con las mismas ${cuantos(buscarServidor(estado, 's5')?.registro.length ?? 0, 'entrada')}. S5 pierde las ${cuantos(SOBRAN_EN_S5, 'entrada')} de los mandatos 2 y 3, que apuntó cuando mandaba él y que no llegaron a confirmarse. S1 no pregunta en qué se diferencian: prueba con la última posición y, cada vez que le dicen que no, retrocede una. Del registro de S1 no se borra nada: un líder solo añade.`,
  },
};

const confirmadoNoSePierde: EscenaDeRaft = {
  id: 'confirmado-no-se-pierde',
  titulo: 'Confirma y se apaga',
  invitacion:
    'S1 confirmó B cuando la tenían S1, S2 y S3, y acto seguido se apagó. S4 y S5 no llegaron a recibirla. Haz que se presente quien quieras y pida el voto a quien quieras.',
  configuracion: {
    ...porRondas,
    alcance: 'justos',
    servidores: [
      alFrente('s1', 1, [1, 1]),
      partida('s2', 1, [1, 1], 's1'),
      partida('s3', 1, [1, 1], 's1'),
      partida('s4', 1, [1], 's1'),
      partida('s5', 1, [1], 's1'),
    ],
    confirmadas: 2,
    topes: { mandato: 2, ordenes: 0, reinicios: 0 },
    guion: [],
  },
  preparacion: [apagar('s1')],
  horizonte: 12,
  fotogramas: [0, 1, 3],
  prediccion: {
    pregunta: '¿Puede ganar las próximas elecciones un servidor que no tenga B?',
    opciones: [
      'Sí, si consigue que le voten dos más',
      'No, no hay manera de que reúna tres votos',
      'Sí, pero después le copian B los demás',
    ],
    segun: 'todas-las-historias',
    correcta: (finales) => {
      const ganadores = finales.flatMap(({ estado }) => estado.historia.lideres);
      const sinB = ganadores.filter(({ quienes }) => quienes.some((id) => id === 's4' || id === 's5'));
      return sinB.length === 0 ? 1 : 0;
    },
    explicacion: (finales) => {
      const ganan = new Set(
        finales.flatMap(({ estado }) =>
          estado.historia.lideres.filter(({ mandato }) => mandato > 1).flatMap(({ quienes }) => quienes),
        ),
      );
      return `En los ${numero(finales.length)} finales posibles solo ganan ${nombres([...ganan].toSorted())}. A S4 y a S5 les hacen falta tres votos. Entre ellos juntan dos, y el tercero tendría que darlo S2 o S3, que tienen B y no votan a quien tenga menos que ellos. Que una mayoría la tenga y que otra mayoría vote obliga a que alguien esté en las dos.`;
    },
  },
};

const FIGURA_8: readonly Previsto[] = enOrden(
  apagar('s1'),
  convocar('s5', 's3', 's4'),
  pedir('s5'),
  apagar('s5'),
  encender('s1'),
  convocar('s1', 's2', 's3', 's4'),
  copiar('s1', 's2'),
  copiar('s1', 's3'),
  copiar('s1', 's3'),
  pedir('s1'),
  apagar('s1'),
  encender('s5'),
  convocar('s5', 's2', 's3', 's4'),
  copiar('s5', 's2'),
  copiar('s5', 's2'),
  copiar('s5', 's3'),
  copiar('s5', 's3'),
);

const laFigura8Con = (quitadas: readonly Regla[]): ConfiguracionDeRaft => ({
  ...porRondas,
  quitadas,
  servidores: [
    alFrente('s1', 2, [1, 2]),
    partida('s2', 2, [1, 2], 's1'),
    partida('s3', 2, [1], 's1'),
    partida('s4', 2, [1], 's1'),
    partida('s5', 2, [1], 's1'),
  ],
  confirmadas: 1,
  topes: { mandato: 5, ordenes: 5, reinicios: 0 },
  guion: FIGURA_8,
});

const laFigura8: EscenaDeRaft = {
  id: 'la-figura-8',
  titulo: 'B llega a tres de cinco',
  invitacion:
    'S1 deja B en un solo vecino y se apaga. S5 gana sin saber nada de ella, apunta C y se apaga también. S1 vuelve, manda otra vez y consigue que B esté en tres de cinco. Mira qué pasa después.',
  configuracion: laFigura8Con(['contar-solo-lo-de-su-mandato']),
  comparar: {
    rotulos: ['Confirma por recuento', 'Espera a una suya'],
    configuracion: laFigura8Con([]),
  },
  horizonte: 40,
  fotogramas: [0, 3, 9, 13, 17],
  prediccion: {
    pregunta: '¿Puede S1, que manda en el mandato 4, dar por confirmada B, que es del 2 y ya está en tres?',
    opciones: [
      'Sí: tres de cinco es la mayoría',
      'No: otro líder todavía puede borrarla',
      'Da igual, porque S5 ya no puede ganar',
    ],
    segun: 'las-dos-historias',
    correcta: ([contando, esperando]) => {
      if (contando.estado.historia.choques.length > 0) return 1;
      return esperando.estado.historia.lideres.some(({ mandato }) => mandato === 5) ? 0 : 2;
    },
    explicacion: ([contando, esperando]) => {
      const choque = contando.estado.historia.choques[0];
      const dice =
        choque === undefined
          ? ''
          : ` ${nombre(choque.servidor)} aplica otra cosa en la posición ${choque.posicion}, y dos letreros que tendrían que ser iguales ya no lo son.`;
      return `S5 gana el mandato 5 con los votos de S2, S3 y S4, porque su última entrada es del mandato 3 y las de ellos son del 1 o del 2. Después les hace borrar B a S2 y a S3.${dice} Por eso un líder solo cuenta copias de lo que ha apuntado él en su mandato. Cuando una suya llega a la mayoría, arrastra a todas las de antes. En la historia que espera, el grupo acaba con «${leer(esperando.estado.historia.confirmadas.map(({ orden }) => orden))}» y nadie se contradice.`;
    },
  },
};

const VUELVE = 300;

const sinMayoria: EscenaDeRaft = {
  id: 'sin-mayoria',
  titulo: 'Quedan dos de cinco',
  invitacion:
    'Se apagan S3, S4 y S5. A S1 le siguen pidiendo cosas, y S2 las copia. Mira si S1 llega a contestar al cliente, y cuándo.',
  configuracion: {
    ...conReloj,
    ...mandaS1(),
    guion: [
      a(20, apagar('s3')),
      a(22, apagar('s4')),
      a(24, apagar('s5')),
      a(40, pedir('s1')),
      a(VUELVE, encender('s4')),
    ],
  },
  horizonte: 16,
  fotogramas: [0, 4, 7, 16],
  prediccion: {
    pregunta: '¿Cuándo le puede decir S1 al cliente que su orden, que ya tienen él y S2, está confirmada?',
    opciones: [
      'Enseguida: la tienen todos los que están encendidos',
      'Cuando vuelva uno cualquiera de los apagados',
      'Cuando vuelvan los tres',
    ],
    segun: 'esta-historia',
    hastaElHorizonte: true,
    correcta: ([{ estado }]) => {
      const confirmada = estado.historia.confirmadas.length > 1;
      if (!confirmada) return 2;
      return estado.ahora < VUELVE ? 0 : 1;
    },
    explicacion: ([{ estado }]) =>
      `Se confirma en cuanto ${nombres(
        encendidos(estado)
          .filter(({ id }) => id !== 's1' && id !== 's2')
          .map(({ id }) => id),
      )} vuelve y la copia: ya la tienen tres de cinco. Los apagados cuentan para la mayoría, porque S1 no sabe si están apagados o al otro lado de un cable cortado, mandando por su cuenta. Con cinco servidores, el grupo aguanta que fallen dos. Con tres fallos no se equivoca, pero se para.`,
  },
};

const vuelveConPrisa: EscenaDeRaft = {
  id: 'vuelve-con-prisa',
  titulo: 'El que vuelve con prisa',
  invitacion:
    'S5 se queda aislado. Como no le llega ningún latido, se presenta una y otra vez, y con cada intento sube su mandato. Mira qué pasa cuando vuelve la red, con S1 mandando sin ningún problema.',
  configuracion: {
    ...conReloj,
    semilla: 43,
    ...mandaS1(),
    guion: [a(10, { tipo: 'partir', lado: ['s5'] }), a(30, pedir('s1')), a(620, { tipo: 'reparar-todo' })],
  },
  horizonte: 40,
  fotogramas: [0, 2, 12, 40],
  prediccion: {
    pregunta: '¿Puede S5, al que le falta la última orden, hacer que S1 deje de mandar?',
    opciones: [
      'No: con el registro atrasado nadie le hace caso',
      'Sí: trae un mandato mayor, y S1 deja de mandar al verlo',
      'Sí, y además se queda de líder',
    ],
    segun: 'esta-historia',
    hastaElHorizonte: true,
    correcta: ([{ estado }]) => {
      const { lideres: ganadores } = estado.historia;
      if (ganadores.some(({ mandato, quienes }) => mandato > 1 && quienes.includes('s5'))) return 2;
      return (buscarServidor(estado, 's1')?.mandato ?? 1) > 1 ? 1 : 0;
    },
    explicacion: ([{ estado }]) => {
      const manda = lideres(estado)[0];
      return `S5 volvió con un mandato más alto que el de los demás, y al que ve un mandato mayor le toca hacerse seguidor. ${manda === undefined ? 'El grupo todavía no ha elegido a otro.' : `Hubo que votar otra vez, y ahora manda ${nombre(manda.id)} en el mandato ${manda.mandato}.`} No se pierde nada, pero durante un momento nadie atiende a los clientes. El artículo propone un remedio que aquí no está puesto: no hacer caso de quien pide el voto si hace menos de un plazo mínimo que se ha oído al líder.`;
    },
  },
};

const conUnDisco = (disco: Disco): ConfiguracionDeRaft => ({
  ...porRondas,
  alcance: 'justos',
  servidores: [alFrente('s1', 1, [1]), partida('s2', 1, [1], 's1'), partida('s3', 0, [])],
  confirmadas: 1,
  topes: { mandato: 3, ordenes: 2, reinicios: 0 },
  guion: enOrden(
    { tipo: 'reiniciar', servidor: 's2', disco },
    convocar('s3', 's2'),
    pedir('s3'),
    copiar('s3', 's2'),
  ),
});

const elDiscoVacio: EscenaDeRaft = {
  id: 'el-disco-vacio',
  titulo: 'Vuelve sin recordar nada',
  invitacion:
    'S1 confirmó A con el voto y la copia de S2. S3 no se ha enterado de nada. S2 se reinicia: en una historia encuentra su disco, y en la otra le han puesto uno nuevo. Después se presenta S3.',
  configuracion: conUnDisco('vacio'),
  comparar: { rotulos: ['Con el disco vacío', 'Con su disco'], configuracion: conUnDisco('intacto') },
  horizonte: 4,
  fotogramas: [0, 1, 2, 4],
  prediccion: {
    pregunta: '¿Qué puede pasar con A si S2 vuelve con el disco vacío y S3 le pide el voto?',
    opciones: [
      'Nada: S1 la sigue teniendo',
      'Que S3 gane sin tenerla y confirme otra cosa en su lugar',
      'Que S2 se niegue a votar hasta recuperar lo que tenía',
    ],
    segun: 'las-dos-historias',
    hastaElHorizonte: true,
    correcta: ([vacio]) => {
      if (vacio.estado.historia.choques.length > 0) return 1;
      return buscarServidor(vacio.estado, 's2')?.voto === null ? 2 : 0;
    },
    explicacion: ([vacio, intacto]) => {
      const { choques, lideres: ganadores } = vacio.estado.historia;
      const dobles = ganadores.filter(({ quienes }) => quienes.length > 1);
      const mismo = dobles[0] === undefined ? '' : ` Hay dos líderes en el mandato ${dobles[0].mandato}.`;
      const pisa =
        choques[0] === undefined
          ? ''
          : ` En la posición ${choques[0].posicion}, donde S1 aplicó A, ahora hay otra orden aplicada.`;
      const conDisco = lideres(intacto.estado).some(({ id }) => id === 's3')
        ? 'Con su disco, S3 también gana.'
        : 'Con su disco, S2 recuerda que tiene A y no vota a S3.';
      return `S2 votó en el mandato 1 y ya no lo sabe, así que vuelve a votar.${mismo}${pisa} ${conDisco} Raft cuenta con que un servidor que se cae vuelve recordando su mandato, su voto y su registro. Por eso los escribe en el disco antes de contestar. A una máquina con el disco nuevo no se le puede dejar votar como si fuera la misma.`;
    },
  },
};

/**
 * Tres servidores justo antes de que algo pueda torcerse: S1 apuntó A y se quedó solo antes de repartirla,
 * y S3 acaba de ganar el mandato 2 con el voto de S2. S1 todavía no lo sabe. Desde aquí, y con cuatro
 * mandatos, dos órdenes y un reinicio como mucho, se pueden mirar todas las situaciones posibles.
 */
export const comienzoSin = (
  quitadas: readonly Regla[],
  guion: readonly Previsto[] = [],
): ConfiguracionDeRaft => ({
  ...porRondas,
  alcance: 'justos',
  quitadas,
  servidores: [{ ...alFrente('s1', 1, [1]), alGanar: 0 }, partida('s2', 2, [], 's3'), alFrente('s3', 2, [])],
  confirmadas: 0,
  topes: { mandato: 4, ordenes: 2, reinicios: 1 },
  guion,
});

/** Los tres primeros pasos son los mismos. Después cada historia sigue por donde la han dejado. */
const VOTAR_SIN_MIRAR = [pedir('s3'), copiar('s3', 's1'), convocar('s2', 's1')];
const SI_GANA_S2 = enOrden(...VOTAR_SIN_MIRAR, pedir('s2'), copiar('s2', 's1'));
const SI_NO_GANA = enOrden(...VOTAR_SIN_MIRAR, copiar('s3', 's1'), convocar('s3', 's1'));

const quitarUnaRegla: EscenaDeRaft = {
  id: 'quitar-una-regla',
  titulo: 'Quita una regla',
  invitacion:
    'S1 apuntó A y se quedó solo. S3 acaba de ganar con el voto de S2. Falta una regla: ahora se vota a quien lo pida, sin comparar los registros. Los tres primeros pasos son la historia más corta que estropea algo, y los otros dos, lo que viene detrás. Cuando acabes, quita otra regla y busca la suya.',
  configuracion: comienzoSin(['votar-al-que-esta-al-dia'], SI_GANA_S2),
  comparar: {
    rotulos: ['Sin comparar registros', 'Con todas las reglas'],
    configuracion: comienzoSin([], SI_NO_GANA),
  },
  horizonte: 5,
  fotogramas: [0, 2, 3, 5],
  prediccion: {
    pregunta: '¿Qué garantía cae primero si se vota sin comparar los registros?',
    opciones: [
      'Un líder por mandato: ganarán dos a la vez',
      'El líder está completo: ganará uno al que le falta algo confirmado',
      'Registros que coinciden: habrá dos entradas distintas en el mismo sitio',
    ],
    segun: 'las-dos-historias',
    hastaElHorizonte: true,
    correcta: ([{ estado }]) => {
      const primera = invariantesDeRaft.find(({ seCumple }) => !seCumple(estado))?.nombre;
      if (primera === UN_LIDER) return 0;
      return primera === COMPLETO ? 1 : 2;
    },
    explicacion: ([sin, conTodas]) => {
      const s2 = buscarServidor(sin.estado, 's2');
      const otra = buscarServidor(conTodas.estado, 's3');
      const [choque] = sin.estado.historia.choques;
      const despues =
        choque === undefined
          ? 'En cuanto mande algo a S1 le hará borrar B.'
          : 'Luego le hace borrar B a S1 y confirma C en la misma posición: el letrero de S3 dice una cosa y el de S2 otra.';
      return `S3 confirma B con la copia de S1. S2 gana el mandato ${s2?.mandato ?? 0} con un registro en el que falta B. ${despues} Con la regla puesta, S1 ve que el registro de S2 va por detrás del suyo y no le vota${otra?.papel === 'lider' ? ', S3 vuelve a ganar y B sigue en su sitio' : ''}. Cada regla de Raft está para impedir una historia así. Quita otra y pide que se busque: con tres servidores se puede mirar todo lo que cabe en cuatro mandatos.`;
    },
  },
};

const libre: EscenaDeRaft = {
  id: 'libre',
  titulo: 'A tu manera',
  invitacion:
    'Cinco servidores en marcha. Corta cables, apaga máquinas, adelanta relojes, coge un mensaje y piérdelo. Intenta que dos letreros digan cosas distintas.',
  configuracion: {
    ...conReloj,
    ...mandaS1(),
    perdida: 0.03,
    guion: [
      a(30, pedir('s1')),
      a(140, pedir('s1')),
      a(200, apagar('s1')),
      a(700, encender('s1')),
      // Hasta que el líder nuevo no apunte una orden suya, no puede dar por confirmada la última de S1.
      a(900, pedir('s2')),
    ],
  },
  horizonte: 80,
  fotogramas: [0],
};

export const escenariosDeRaft: readonly [EscenaDeRaft, ...EscenaDeRaft[]] = [
  seCaeElLider,
  unaOrden,
  dosCandidatos,
  plazosIguales,
  partidoEnDos,
  elRegistroQueSobra,
  confirmadoNoSePierde,
  laFigura8,
  sinMayoria,
  vuelveConPrisa,
  elDiscoVacio,
  quitarUnaRegla,
  libre,
];
