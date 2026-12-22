import type { Escenario, Final } from '#dominio/laboratorios/nucleo/motor.ts';
import { cuantos } from '../comun/texto.ts';
import type { AccionDeRaft } from './acciones.ts';
import { buscarServidor, leer, letraDe, lideres } from './estado.ts';
import type { ConfiguracionDeRaft, EstadoDeRaft, Partida, Previsto } from './estado.ts';
import { nombre, nombres } from './narracion.ts';
import { GRUPO } from './reglas.ts';
import type { IdServidor, Regla } from './reglas.ts';

type Escena = Escenario<ConfiguracionDeRaft, EstadoDeRaft, AccionDeRaft>;

/** Los plazos que recomienda el artículo (§ 9.3), y un latido cada mitad del plazo más corto, como en sus medidas. */
const CON_RELOJ = {
  grano: 'reloj',
  semilla: 1,
  plazo: { minimo: 150, maximo: 300 },
  latido: 75,
  viaje: { minimo: 4, maximo: 10 },
  perdida: 0,
  quitadas: [],
  topes: { mandato: 0, ordenes: 0, reinicios: 0 },
  alcance: 'todos',
  confirmadas: 0,
  guion: [],
} as const satisfies Partial<ConfiguracionDeRaft>;

const POR_RONDAS = { ...CON_RELOJ, grano: 'ronda' } as const;

/** Un grupo en calma: todos tienen lo mismo y saben quién manda. */
const enCalma = (
  grupo: readonly IdServidor[],
  lider: IdServidor,
  mandato: number,
  registro: readonly number[] = [],
): readonly Partida[] => grupo.map((id) => ({ id, mandato, voto: lider, registro, lider: id === lider }));

const alaHora = (en: number, accion: AccionDeRaft): Previsto => ({ en, accion });
const seguidas = (...acciones: readonly AccionDeRaft[]): readonly Previsto[] =>
  acciones.map((accion) => ({ en: 0, accion }));

const pedir = (servidor: IdServidor): AccionDeRaft => ({ tipo: 'pedir', servidor });
const apagar = (servidor: IdServidor): AccionDeRaft => ({ tipo: 'apagar', servidor });
const encender = (servidor: IdServidor): AccionDeRaft => ({ tipo: 'encender', servidor, disco: 'intacto' });
const convocar = (servidor: IdServidor, ...alcanza: readonly IdServidor[]): AccionDeRaft => ({
  tipo: 'convocar',
  servidor,
  alcanza,
});
const copiar = (de: IdServidor, ...a: readonly IdServidor[]): readonly AccionDeRaft[] =>
  a.map((otro) => ({ tipo: 'copiar', de, a: otro }));

const registroDe = (estado: EstadoDeRaft, id: IdServidor): string =>
  leer((buscarServidor(estado, id)?.registro ?? []).map(({ orden }) => orden));
const letreroDe = (estado: EstadoDeRaft, id: IdServidor): string =>
  leer(buscarServidor(estado, id)?.letrero ?? []);
const confirmadas = ({ historia }: EstadoDeRaft): string =>
  leer(historia.confirmadas.map(({ orden }) => orden));
const quienManda = (estado: EstadoDeRaft): IdServidor | null => lideres(estado)[0]?.id ?? null;
/** Los que han ganado un mandato, en orden. */
const ganadores = ({ historia }: EstadoDeRaft): readonly IdServidor[] =>
  historia.lideres.flatMap(({ quienes }) => quienes);

const opcion = (...condiciones: readonly boolean[]): number => condiciones.indexOf(true);

const unaOrden: Escena = {
  id: 'una-orden',
  titulo: 'Una orden, cinco copias',
  invitacion:
    'S1 manda y un cliente le pide algo. Sigue la entrada nueva hasta los otros cuatro y mira en qué momento contesta S1 al cliente.',
  configuracion: {
    ...CON_RELOJ,
    servidores: enCalma(GRUPO, 's1', 1),
    guion: [alaHora(20, pedir('s1'))],
  },
  horizonte: 8,
  fotogramas: [0, 2, 5, 8],
  prediccion: {
    pregunta: '¿Cuántas respuestas espera S1 antes de decirle al cliente que su orden está a salvo?',
    opciones: ['Ninguna, le basta con apuntarla', 'Dos de las cuatro', 'Las cuatro'],
    segun: 'esta-historia',
    hastaElHorizonte: true,
    correcta: ([{ estado }]) => {
      const lider = buscarServidor(estado, 's1');
      const contestaron = lider?.cuentas.filter(({ coincide }) => coincide > 0).length ?? 0;
      return confirmadas(estado) === '' ? -1 : opcion(contestaron < 2, contestaron < 4, true);
    },
    explicacion: ([{ estado }]) =>
      `Con la suya y dos más ya son tres de cinco, y S1 da por confirmada ${confirmadas(estado)}. Esperar a todos parece más seguro, pero entonces una sola máquina apagada pararía al grupo entero. Con tres basta, porque cualquier líder futuro necesitará tres votos, y entre esos tres habrá al menos uno que la tenga.`,
  },
};

const seCaeElLider: Escena = {
  id: 'se-cae-el-lider',
  titulo: 'Se cae el líder',
  invitacion:
    'S1 manda un latido cada 75 ms. Se apaga justo después de uno. Mira los plazos de los otros cuatro: el primero al que se le acabe se presentará.',
  configuracion: {
    ...CON_RELOJ,
    servidores: enCalma(GRUPO, 's1', 1),
    guion: [alaHora(80, apagar('s1'))],
  },
  horizonte: 10,
  fotogramas: [0, 3, 6, 10],
  prediccion: {
    pregunta: '¿Cuánto tiempo pasa desde que se apaga S1 hasta que hay otro líder?',
    opciones: ['Menos de 100 ms', 'Entre 100 y 320 ms', 'Más de un segundo'],
    segun: 'esta-historia',
    hastaElHorizonte: true,
    correcta: ([{ estado }]) => {
      if (quienManda(estado) === null) return -1;
      const espera = estado.ahora - 80;
      return opcion(espera < 100, espera <= 320, espera > 1000);
    },
    explicacion: ([{ estado }]) =>
      `En el milisegundo ${estado.ahora} ya manda ${nombre(quienManda(estado) ?? 's1')}, ${estado.ahora - 80} ms después de la caída. Casi todo es espera: nadie avisa de que S1 se ha apagado, y los demás solo lo notan porque deja de latir. En cuanto uno se presenta, la votación dura lo que tardan un mensaje de ida y otro de vuelta.`,
  },
};

const DOS_A_LA_VEZ = {
  ...CON_RELOJ,
  grano: 'mensaje',
  servidores: enCalma(GRUPO, 's3', 1).map((partida) => ({ ...partida, lider: false })),
} as const;

const dosCandidatos: Escena = {
  id: 'dos-candidatos',
  titulo: 'Dos se presentan a la vez',
  invitacion:
    'S3 mandaba y se ha apagado. A S1 y a S2 se les acaba el plazo en el mismo instante y los dos piden el voto. Aquí no hay reloj: decide tú qué mensaje llega antes.',
  configuracion: DOS_A_LA_VEZ,
  preparacion: [
    apagar('s3'),
    { tipo: 'cortar', uno: 's1', otro: 's2' },
    { tipo: 'adelantar', servidor: 's1' },
    { tipo: 'adelantar', servidor: 's2' },
  ],
  horizonte: 12,
  fotogramas: [0, 2, 4, 8],
  prediccion: {
    pregunta: '¿Cómo puede acabar esta votación, según el orden en que lleguen los mensajes?',
    opciones: ['Siempre gana uno de los dos', 'Gana uno, o no gana ninguno', 'Pueden ganar los dos'],
    segun: 'todas-las-historias',
    correcta: (finales) => {
      const cuantosGanan = finales.map(({ estado }) => lideres(estado).length);
      return opcion(Math.max(...cuantosGanan) > 1, false) === 0
        ? 2
        : opcion(Math.min(...cuantosGanan) > 0, true);
    },
    explicacion: (finales) => {
      const sinGanador = finales.filter(({ estado }) => lideres(estado).length === 0).length;
      return `De los ${finales.length} finales distintos, en ${sinGanador} no gana nadie: S4 vota a uno, S5 al otro, y los dos se quedan con 2 votos de los 3 que hacen falta. Nunca ganan los dos, porque cada servidor da un solo voto en cada mandato. Cuando hay empate, el mandato se queda sin líder y habrá que volver a votar en el siguiente.`;
    },
  },
};

/** Una caída con los plazos sorteados en un intervalo tan estrecho como se quiera. */
const caidaConPlazos = (minimo: number, maximo: number): ConfiguracionDeRaft => ({
  ...CON_RELOJ,
  plazo: { minimo, maximo },
  viaje: { minimo: 7, maximo: 7 },
  servidores: enCalma(GRUPO, 's1', 1),
  guion: [alaHora(8, apagar('s1'))],
});

const empateTrasEmpate: Escena = {
  id: 'empate-tras-empate',
  titulo: 'Si todos esperan lo mismo',
  invitacion:
    'En una historia, cada servidor sortea su plazo entre 150 y 300 ms. En la otra esperan todos 150 ms exactos. S1 se apaga y hay que elegir a otro.',
  configuracion: caidaConPlazos(150, 150),
  horizonte: 60,
  fotogramas: [0, 5, 20, 60],
  comparar: {
    rotulos: ['Todos 150 ms', 'Sorteado entre 150 y 300 ms'],
    configuracion: caidaConPlazos(150, 300),
  },
  prediccion: {
    pregunta: '¿En qué historia hay un líder nuevo al terminar?',
    opciones: ['En las dos', 'Solo cuando el plazo se sortea', 'Solo cuando todos esperan lo mismo'],
    segun: 'las-dos-historias',
    hastaElHorizonte: true,
    correcta: ([iguales, sorteados]) => {
      const [a, b] = [quienManda(iguales.estado) !== null, quienManda(sorteados.estado) !== null];
      return opcion(a && b, b, a);
    },
    explicacion: ([iguales, sorteados]) =>
      `Cuando todos esperan lo mismo se presentan los cuatro a la vez, cada uno se vota a sí mismo y no gana nadie. Vuelven a esperar lo mismo y vuelven a chocar: van por el mandato ${Math.max(...iguales.estado.servidores.map(({ mandato }) => mandato))}. Con el sorteo, ${nombre(quienManda(sorteados.estado) ?? 's1')} se adelanta y recoge los votos antes de que despierten los demás. En sus medidas, los autores tampoco veían acabar la elección en 10 segundos si no había sorteo.`,
  },
};

const partidoEnDos: Escena = {
  id: 'partido-en-dos',
  titulo: 'Partido en dos',
  invitacion:
    'S1 manda y se queda a solas con S2. Un cliente le pide B a él, y otro le pide C al líder que eligen los otros tres. Después se arreglan los cables. Mira qué queda en cada registro.',
  configuracion: {
    ...CON_RELOJ,
    servidores: enCalma(GRUPO, 's1', 1, [1]),
    confirmadas: 1,
    guion: [
      alaHora(20, { tipo: 'partir', lado: ['s1', 's2'] }),
      alaHora(40, pedir('s1')),
      alaHora(420, pedir('s3')),
      alaHora(420, pedir('s4')),
      alaHora(420, pedir('s5')),
      alaHora(520, { tipo: 'reparar-todo' }),
    ],
  },
  horizonte: 60,
  fotogramas: [0, 5, 20, 40, 60],
  prediccion: {
    pregunta: '¿Qué ha sido de B, la orden que aceptó S1 cuando ya estaba aislado?',
    opciones: [
      'La tienen todos, detrás de C',
      'Se ha borrado, y a su cliente nunca le dijeron que estuviera confirmada',
      'Se ha borrado, aunque S1 le había dicho a su cliente que estaba confirmada',
    ],
    segun: 'esta-historia',
    hastaElHorizonte: true,
    correcta: ([{ estado }]) => {
      const quedan = GRUPO.some((id) => registroDe(estado, id).includes('B'));
      return opcion(quedan, !confirmadas(estado).includes('B'), true);
    },
    explicacion: ([{ estado }]) =>
      `Todos acaban con ${registroDe(estado, 's1')}. Durante un rato hubo dos líderes, pero de mandatos distintos. S1 apuntó B y solo la pudo copiar en S2: dos de cinco no son mayoría, así que nunca la confirmó ni contestó al cliente. Al volver a ver a los demás descubrió el mandato ${Math.max(...estado.servidores.map(({ mandato }) => mandato))} y copió el registro del nuevo líder.`,
  },
};

/** La figura 7 del artículo sin los seguidores «a» y «c», que son como «b» y «d» con menos diferencia. */
const FIGURA_7: readonly Partida[] = [
  { id: 's1', mandato: 8, voto: 's1', registro: [1, 1, 1, 4, 4, 5, 5, 6, 6, 6], lider: true },
  { id: 's2', mandato: 8, voto: 's1', registro: [1, 1, 1, 4], lider: false },
  { id: 's3', mandato: 7, voto: 's3', registro: [1, 1, 1, 4, 4, 5, 5, 6, 6, 6, 7, 7], lider: false },
  { id: 's4', mandato: 8, voto: 's1', registro: [1, 1, 1, 4, 4, 4, 4], lider: false },
  { id: 's5', mandato: 8, voto: 's1', registro: [1, 1, 1, 2, 2, 2, 3, 3, 3, 3, 3], lider: false },
];

const elRegistroQueSobra: Escena = {
  id: 'el-registro-que-sobra',
  titulo: 'A unos les falta y a otros les sobra',
  invitacion:
    'S1 acaba de ganar el mandato 8. A S2 le faltan entradas, a S3 le sobran, y a S4 y a S5 les pasan las dos cosas. S1 solo puede preguntar, de una en una, si coinciden. Mira cómo encuentra el punto donde se separaron.',
  configuracion: {
    ...POR_RONDAS,
    servidores: FIGURA_7,
    confirmadas: 3,
    topes: { mandato: 8, ordenes: 0, reinicios: 0 },
    guion: seguidas(
      ...copiar('s1', ...Array.from({ length: 8 }, () => 's5' as const)),
      ...copiar('s1', ...Array.from({ length: 6 }, () => 's4' as const)),
      ...copiar('s1', ...Array.from({ length: 7 }, () => 's2' as const)),
      ...copiar('s1', 's3'),
      pedir('s1'),
      ...copiar('s1', 's3', 's2', 's4', 's5', 's2', 's3', 's4', 's5'),
    ),
  },
  horizonte: 40,
  fotogramas: [0, 7, 8, 14, 21, 24, 31],
  prediccion: {
    pregunta: '¿Qué pasa con las dos entradas que le sobran a S3, las del mandato 7?',
    opciones: [
      'S1 las copia, porque son más nuevas que las suyas',
      'Se quedan donde están hasta que llega otra entrada a esa posición, y entonces se borran',
      'Se quedan para siempre, porque S3 ya las había apuntado',
    ],
    segun: 'esta-historia',
    correcta: ([{ estado }]) => {
      const suyas = buscarServidor(estado, 's3')?.registro ?? [];
      const enElLider = buscarServidor(estado, 's1')?.registro.some(({ mandato }) => mandato === 7) ?? false;
      return opcion(enElLider, !suyas.some(({ mandato }) => mandato === 7), true);
    },
    explicacion: ([{ estado }]) =>
      `Los cinco registros acaban diciendo ${registroDe(estado, 's1')}. Un líder nunca cambia el suyo: son los demás los que se ajustan a él. S3 no borra lo que le sobra al primer latido, porque ese latido no lleva nada que choque. Lo borra cuando llega la orden nueva y necesita la posición 11.`,
  },
};

const RECIEN_CONFIRMADA: ConfiguracionDeRaft = {
  ...POR_RONDAS,
  servidores: enCalma(GRUPO, 's1', 1),
  topes: { mandato: 2, ordenes: 1, reinicios: 0 },
  alcance: 'justos',
};

const confirmadoNoSePierde: Escena = {
  id: 'confirmado-no-se-pierde',
  titulo: 'Lo confirmado no se pierde',
  invitacion:
    'S1 ha confirmado A con la copia de S2 y la de S3, y se apaga antes de contárselo a nadie más. Elige tú quién se presenta y a quién le pide el voto. Intenta que gane alguien que no tenga A.',
  configuracion: RECIEN_CONFIRMADA,
  preparacion: [pedir('s1'), ...copiar('s1', 's2', 's3'), apagar('s1')],
  horizonte: 12,
  fotogramas: [0, 1, 3],
  prediccion: {
    pregunta: '¿Quién puede ganar las elecciones del mandato 2, si S4 y S5 no tienen A?',
    opciones: ['Cualquiera de los cuatro', 'Solo S2 o S3', 'Solo S4 o S5, que tienen el registro más corto'],
    segun: 'todas-las-historias',
    correcta: (finales) => {
      const ganan = new Set(finales.flatMap(({ estado }) => ganadores(estado).slice(1)));
      const conA = ganan.has('s2') || ganan.has('s3');
      const sinA = ganan.has('s4') || ganan.has('s5');
      return opcion(conA && sinA, conA, sinA);
    },
    explicacion: (finales) => {
      const ganan = [...new Set(finales.flatMap(({ estado }) => ganadores(estado).slice(1)))].toSorted();
      return `Se ha mirado todo lo que puede pasar, ${cuantos(finales.length, 'final', 'finales')} distintos, y solo ganan ${nombres(ganan)}. S4 necesita tres votos y como mucho puede juntar el suyo y el de S5: los otros dos ven que su registro va por detrás y se niegan. Tres servidores tienen A y hacen falta tres votos, así que siempre hay que pedirle el voto a alguno que la tenga.`;
    },
  },
};

/** Lo que pasa en la figura 8 del artículo, del panel (a) al (d). */
const GUION_DE_LA_FIGURA_8 = seguidas(
  // (a) S1 manda en el mandato 2 y solo le da tiempo a copiar su entrada en S2.
  convocar('s1', 's2', 's3', 's4', 's5'),
  pedir('s1'),
  ...copiar('s1', 's2'),
  // (b) S1 se cae. S5 gana el mandato 3 con los votos de S3 y S4, y apunta otra cosa.
  apagar('s1'),
  convocar('s5', 's3', 's4'),
  pedir('s5'),
  // (c) S5 se cae. S1 vuelve, gana el mandato 4 y sigue copiando la entrada del mandato 2.
  apagar('s5'),
  encender('s1'),
  convocar('s1', 's2', 's3', 's4'),
  ...copiar('s1', 's2', 's3', 's3'),
  // (d) S1 se cae. S5 vuelve y gana, porque su última entrada es del mandato 3.
  apagar('s1'),
  encender('s5'),
  convocar('s5', 's2', 's3', 's4'),
  pedir('s5'),
  ...copiar('s5', 's2', 's2', 's3', 's3', 's4', 's4'),
);

const figura8 = (...quitadas: readonly Regla[]): ConfiguracionDeRaft => ({
  ...POR_RONDAS,
  quitadas,
  servidores: enCalma(GRUPO, 's2', 1, [1]).map((partida) => ({ ...partida, lider: false })),
  confirmadas: 1,
  topes: { mandato: 5, ordenes: 4, reinicios: 0 },
  guion: GUION_DE_LA_FIGURA_8,
});

const laFigura8: Escena = {
  id: 'la-figura-8',
  titulo: 'La mayoría la tiene, y aun así se pierde',
  invitacion:
    'S1 apunta B, se cae, vuelve a ganar y consigue copiarla en tres servidores. En una historia la da por confirmada solo con contarlos. En la otra espera. Sigue a B hasta el final.',
  configuracion: figura8('contar-solo-lo-de-su-mandato'),
  horizonte: 26,
  fotogramas: [3, 6, 12, 16, 23],
  comparar: {
    rotulos: ['Cuenta cualquier entrada', 'Cuenta solo las de su mandato'],
    configuracion: figura8(),
  },
  prediccion: {
    pregunta: '¿En qué historia se borra una orden que ya estaba confirmada?',
    opciones: ['En las dos', 'Solo si el líder cuenta también las entradas de otros mandatos', 'En ninguna'],
    segun: 'las-dos-historias',
    hastaElHorizonte: true,
    correcta: ([cuentaTodo, cuentaLoSuyo]) => {
      const pierde = ({ estado }: Final<EstadoDeRaft>): boolean => estado.historia.choques.length > 0;
      return opcion(pierde(cuentaTodo) && pierde(cuentaLoSuyo), pierde(cuentaTodo), !pierde(cuentaLoSuyo));
    },
    explicacion: ([cuentaTodo, cuentaLoSuyo]) =>
      `B llega a estar en tres de cinco, y parece que ya no se puede perder. Pero S5 tiene una entrada del mandato 3, más reciente que B, y eso le basta para ganar y escribir encima. En la primera historia los clientes habían visto confirmada ${confirmadas(cuentaTodo.estado).slice(0, 2)}, y S5 acaba leyendo ${letreroDe(cuentaTodo.estado, 's5')}. En la segunda se confirma ${confirmadas(cuentaLoSuyo.estado)}, y B no llegó a prometerse a nadie. Por eso un líder solo cuenta las copias de lo que ha apuntado en su propio mandato; lo anterior queda confirmado de paso.`,
  },
};

const sinMayoria: Escena = {
  id: 'sin-mayoria',
  titulo: 'Sin mayoría no se avanza',
  invitacion:
    'Se apagan S3, S4 y S5. S1 sigue mandando y acepta una orden. Más tarde vuelve S3. Mira cuándo se confirma.',
  configuracion: {
    ...CON_RELOJ,
    servidores: enCalma(GRUPO, 's1', 1, [1]),
    confirmadas: 1,
    guion: [
      alaHora(20, apagar('s3')),
      alaHora(20, apagar('s4')),
      alaHora(20, apagar('s5')),
      alaHora(40, pedir('s1')),
      alaHora(500, encender('s3')),
    ],
  },
  horizonte: 18,
  fotogramas: [0, 6, 13, 18],
  prediccion: {
    pregunta: '¿Cuándo se confirma B?',
    opciones: [
      'En cuanto la copia S2, porque son los dos únicos encendidos',
      'Cuando vuelve S3 y la copia',
      'Nunca, porque siguen faltando dos',
    ],
    segun: 'esta-historia',
    hastaElHorizonte: true,
    correcta: ([{ estado }]) => {
      const esta = confirmadas(estado).includes('B');
      const laTieneS3 = registroDe(estado, 's3').includes('B');
      return opcion(esta && !laTieneS3, esta, true);
    },
    explicacion: ([{ estado }]) =>
      `B se confirma cuando la tienen S1, S2 y S3, pasado el milisegundo 500. La mayoría se cuenta sobre los cinco, no sobre los que contestan. S1 no sabe si los otros tres están apagados o si es él quien se ha quedado aislado, y al otro lado del corte podría haber otro líder. En ${estado.ahora} ms el grupo ha confirmado ${confirmadas(estado)}.`,
  },
};

const elDiscoVacio: Escena = {
  id: 'el-disco-vacio',
  titulo: 'Vuelve sin memoria',
  invitacion:
    'S1 confirma A con la copia de S2. Después S2 se reinicia. En una historia encuentra su disco como lo dejó, y en la otra, vacío. S3, que no sabe nada de A, le pide el voto.',
  configuracion: {
    ...POR_RONDAS,
    servidores: enCalma(['s1', 's2', 's3'], 's1', 1).map((partida) =>
      partida.id === 's3' ? { ...partida, mandato: 0, voto: null } : partida,
    ),
    topes: { mandato: 3, ordenes: 2, reinicios: 0 },
    alcance: 'justos',
    guion: seguidas(
      pedir('s1'),
      ...copiar('s1', 's2'),
      { tipo: 'reiniciar', servidor: 's2', disco: 'vacio' },
      convocar('s3', 's2'),
      pedir('s3'),
      ...copiar('s3', 's2'),
    ),
  },
  horizonte: 6,
  fotogramas: [0, 2, 4, 6],
  comparar: {
    rotulos: ['Disco vacío', 'Disco intacto'],
    configuracion: {
      ...POR_RONDAS,
      servidores: enCalma(['s1', 's2', 's3'], 's1', 1).map((partida) =>
        partida.id === 's3' ? { ...partida, mandato: 0, voto: null } : partida,
      ),
      topes: { mandato: 3, ordenes: 2, reinicios: 0 },
      alcance: 'justos',
      guion: seguidas(
        pedir('s1'),
        ...copiar('s1', 's2'),
        { tipo: 'reiniciar', servidor: 's2', disco: 'intacto' },
        convocar('s3', 's2'),
      ),
    },
  },
  prediccion: {
    pregunta: '¿Puede ganar S3, que no tiene A, si S2 ha perdido su disco?',
    opciones: [
      'No, la mayoría lo impide en las dos historias',
      'Sí, pero solo si S2 ha perdido el disco',
      'Sí, en las dos historias',
    ],
    segun: 'las-dos-historias',
    hastaElHorizonte: true,
    correcta: ([vacio, intacto]) => {
      const gana = ({ estado }: Final<EstadoDeRaft>): boolean => ganadores(estado).includes('s3');
      return opcion(!gana(vacio) && !gana(intacto), gana(vacio) && !gana(intacto), true);
    },
    explicacion: ([vacio]) =>
      `S2 había votado a S1 en el mandato 1 y tenía A. Sin disco no recuerda ninguna de las dos cosas, y le da su voto a S3 en el mismo mandato 1. Quedan dos líderes de un mismo mandato y dos letreros distintos: S1 lee ${letreroDe(vacio.estado, 's1')} y S3 lee ${letreroDe(vacio.estado, 's3')}. Raft cuenta con que las máquinas se apaguen, pero también con que se acuerden. A una que ha perdido el disco hay que darla de baja y añadirla como nueva.`,
  },
};

/** S1 dejó una orden a medias y S3 acaba de ganar. S1 no se ha enterado. */
export const configuracionSin = (...quitadas: readonly Regla[]): ConfiguracionDeRaft => ({
  ...POR_RONDAS,
  quitadas,
  servidores: [
    { id: 's1', mandato: 1, voto: 's1', registro: [1], lider: true },
    { id: 's2', mandato: 2, voto: 's3', registro: [], lider: false },
    { id: 's3', mandato: 2, voto: 's3', registro: [], lider: true },
  ],
  topes: { mandato: 4, ordenes: 2, reinicios: 1 },
  alcance: 'justos',
});

const GUION_SIN_REGLA = seguidas(pedir('s3'), ...copiar('s3', 's1', 's1'), convocar('s2', 's1'));

const quitarUnaRegla: Escena = {
  id: 'quitar-una-regla',
  titulo: 'Quitar una regla',
  invitacion:
    'S1 apuntó A y se quedó aislado antes de copiarla. S3 acaba de ganar el mandato 2. Ahora los servidores votan sin mirar si el registro del candidato va por detrás. Busca cómo se rompe algo, o deja que lo busque el laboratorio.',
  configuracion: { ...configuracionSin('votar-al-que-esta-al-dia'), guion: GUION_SIN_REGLA },
  horizonte: 4,
  fotogramas: [0, 2, 4],
  comparar: {
    rotulos: ['Votan sin mirar', 'Con todas las reglas'],
    configuracion: { ...configuracionSin(), guion: GUION_SIN_REGLA },
  },
  prediccion: {
    pregunta: '¿Qué le falta al líder del mandato 3 cuando nadie mira su registro antes de votarle?',
    opciones: [
      'Nada, el líder siempre acaba teniéndolo todo',
      'Una orden que S3 ya había confirmado',
      'Una orden que nadie había confirmado',
    ],
    segun: 'las-dos-historias',
    hastaElHorizonte: true,
    correcta: ([sinMirar]) => {
      const { estado } = sinMirar;
      const lider = quienManda(estado);
      const faltan =
        lider === null
          ? []
          : estado.historia.confirmadas.filter(
              ({ orden }) => !registroDe(estado, lider).includes(letraDe(orden)),
            );
      return opcion(lider === 's2' && faltan.length > 0, lider === 's2') === 0
        ? 1
        : opcion(lider !== 's2', false) === 0
          ? 0
          : 2;
    },
    explicacion: ([sinMirar, conTodas]) =>
      `S3 confirmó ${confirmadas(sinMirar.estado)} con la copia de S1. Después S2, que tiene el registro vacío, le pide el voto a S1 y lo consigue. Cuando empiece a mandar, borrará de los demás algo que a un cliente se le dio por seguro. Con la regla puesta, S1 se niega y sigue mandando ${nombre(quienManda(conTodas.estado) ?? 's3')}. Las otras ocho reglas también se pueden quitar, y cada una tiene su historia.`,
  },
};

const libre: Escena = {
  id: 'libre',
  titulo: 'A tu manera',
  invitacion:
    'Cinco servidores y todos sus cables. Pide órdenes, apaga máquinas, corta cables, adelanta relojes, y coge al vuelo un mensaje para retrasarlo, repetirlo o perderlo. Los cinco letreros tienen que decir siempre lo mismo.',
  configuracion: {
    ...CON_RELOJ,
    semilla: 11,
    perdida: 0.02,
    servidores: GRUPO.map((id) => ({ id, mandato: 0, voto: null, registro: [], lider: false })),
    guion: [260, 300, 340, 380, 420, 460, 500, 540].flatMap((en) => [alaHora(en, pedir('s1'))]),
  },
  horizonte: 80,
  fotogramas: [0, 10, 40, 80],
};

export const escenariosDeRaft: readonly [Escena, ...Escena[]] = [
  unaOrden,
  seCaeElLider,
  dosCandidatos,
  empateTrasEmpate,
  partidoEnDos,
  sinMayoria,
  elRegistroQueSobra,
  confirmadoNoSePierde,
  laFigura8,
  elDiscoVacio,
  quitarUnaRegla,
  libre,
];
