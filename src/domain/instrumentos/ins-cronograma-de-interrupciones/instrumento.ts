/** Un cronograma de interrupciones: quién pide paso, quién espera y a quién se deja a medias. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado, registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa, Motor, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import {
  APILAR,
  cerradas,
  DESAPILAR,
  ENCADENAR,
  iniciar,
  laQueToca,
  reducir as avanzar,
  siguiente,
  type Accion,
  type Configuracion,
  type Estado,
  type Fuente,
  type Suceso,
} from './cronograma.ts';
import { contar, deQuienHabla, describir, unidades } from './narracion.ts';
import { examinar, PRIMER_NIVEL } from './piezas.ts';

/** Un suceso y las piezas que han cambiado por él. */
export interface Ocurrido {
  readonly suceso: Suceso;
  readonly piezas: readonly IdPieza[];
}

const todasLasPiezas = (estado: Estado): readonly IdPieza[] =>
  PRIMER_NIVEL.flatMap((id) => [id, ...(examinar(estado, id)?.partes ?? [])]);

/** Cada suceso se queda con las piezas de las que habla, si han cambiado. Las que sobran, con el primero. */
function reducir(antes: Estado, accion: Accion): Transicion<Estado, Ocurrido> {
  const { estado, sucesos } = avanzar(antes, accion);
  const cambiadas = [...new Set([...todasLasPiezas(antes), ...todasLasPiezas(estado)])].filter((id) =>
    haCambiado(examinar(antes, id), examinar(estado, id)),
  );
  const nombradas = new Set(sucesos.flatMap(deQuienHabla));
  const sueltas = cambiadas.filter((id) => !nombradas.has(id));
  return {
    estado,
    sucesos: sucesos.map((suceso, i) => ({
      suceso,
      piezas: [...deQuienHabla(suceso).filter((id) => cambiadas.includes(id)), ...(i === 0 ? sueltas : [])],
    })),
  };
}

const motor: Motor<Configuracion, Estado, Accion, Ocurrido> = {
  id: 'ins-cronograma-de-interrupciones',
  iniciar,
  reducir,
  siguiente,
  describir,
  reloj: { momento: ({ ahora }) => ahora, describir: (momento) => `instante ${momento}` },
  narrar: ({ suceso, piezas }) => ({ texto: contar(suceso), piezas }),
  piezas: () => PRIMER_NIVEL,
  examinar,
  invariantes: [
    {
      nombre: 'cada manejador es más urgente que el que ha dejado a medias',
      seCumple: ({ activas, fuentes }) =>
        activas.every(({ fuente }, lugar) => {
          const debajo = activas[lugar - 1];
          return (
            debajo === undefined ||
            (fuentes[fuente]?.prioridad ?? 0) < (fuentes[debajo.fuente]?.prioridad ?? 0)
          );
        }),
    },
    {
      nombre: 'nadie espera mientras corre algo menos urgente',
      seCumple: (estado) => estado.fase.tipo !== 'corre' || laQueToca(estado) === null,
      exigible: (estado) => !cerradas(estado),
    },
    {
      nombre: 'el procesador no tiene ratos sin apuntar',
      seCumple: ({ diario, ahora }) =>
        diario.reduce((suma, { desde, hasta }) => suma + hasta - desde, 0) === ahora,
    },
  ],
};

const boton = (primera: number, dura: number, prioridad = 2): Fuente => ({
  nombre: 'Botón',
  prioridad,
  primera,
  cada: null,
  dura,
});

const letra = (primera: number, dura: number, cada: number | null = null): Fuente => ({
  nombre: 'Puerto serie',
  prioridad: 1,
  primera,
  cada,
  dura,
});

/** Cuándo empieza por primera vez el manejador de una fuente; `null` si no ha empezado. */
const cuandoEmpieza = ({ diario }: Estado, fuente: number): number | null =>
  diario.find((tramo) => tramo.fuente === fuente)?.desde ?? null;

const enCuantosTrozos = ({ diario }: Estado, fuente: number): number =>
  diario.filter((tramo) => tramo.fuente === fuente).length;

const cuantoAntes = (con: Estado, sin: Estado): number =>
  (cuandoEmpieza(sin, 1) ?? sin.ahora) - (cuandoEmpieza(con, 1) ?? con.ahora);

const encadenados: Configuracion = {
  fuentes: [letra(5, 5), { ...boton(7, 5), prioridad: 2 }],
  seccion: null,
  ahorra: true,
};

export const mesaDelCronograma: Mesa<Configuracion, Estado, Accion, Ocurrido> = {
  ficha: {
    id: 'ins-cronograma-de-interrupciones',
    titulo: 'Un cronograma de interrupciones',
    resumen:
      'Varias fuentes piden paso con prioridades distintas. Mira quién entra, quién espera y a quién se deja a medias.',
    representa: [
      'Un manejador solo se interrumpe si llega algo más urgente, y sigue después por donde iba.',
      'Una petición que no puede entrar se queda apuntada en un bit, uno por fuente. La segunda que llega con ese bit encendido se pierde.',
      'Entre dos manejadores seguidos, el procesador no saca de la pila lo que tendría que volver a meter.',
      'Si algo más urgente llega durante el apilado, entra antes y aprovecha ese apilado.',
    ],
    omite: [
      `Las unidades no son ciclos. Apilar y desapilar cuestan aquí ${APILAR} y ${DESAPILAR}, y encadenar, ${ENCADENAR}. En un chip depende del núcleo y de lo que tarde su memoria.`,
      'Un manejador que tarda siempre lo mismo. Los de verdad tienen ramas y a veces bucles.',
      'Que muchos periféricos no avisan una vez, sino que mantienen la señal hasta que se les atiende. Si el manejador no la quita, al salir vuelve a entrar.',
      'Mientras desapila, este procesador termina, y después apila otra vez si hay alguien esperando. No hemos encontrado en la guía de Arm qué hace ahí un Cortex-M4.',
      'La coma flotante. Si el programa la estaba usando, un Cortex-M4 guarda también sus registros y el marco pasa de 8 palabras a 26.',
      'El otro cierre del Cortex-M4, `BASEPRI`, que solo deja fuera a las que no son más urgentes que un nivel dado.',
      'La subprioridad, que ordena a dos que esperan sin que una interrumpa a la otra.',
    ],
    fuentes: [
      { recurso: 'arm-2010-cortex-m4-dgug', lugar: '§2.3.5 a §2.3.7, p. 2-24 a 2-28' },
      { recurso: 'valvano-2014-ebook-c12-interrupts', lugar: '§12.1' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'adelantar',
      titulo: 'Una letra en mitad del botón',
      invitacion:
        'El manejador del botón es largo y el puerto serie es más urgente. La letra llega cuando el del botón va por la mitad.',
      configuracion: { fuentes: [boton(3, 12), letra(12, 4)], seccion: null, ahorra: true },
      horizonte: 12,
      fotogramas: [1, 3, 5, 8],
      prediccion: {
        pregunta: '¿Qué le pasa al manejador del botón cuando llega la letra?',
        opciones: [
          'Termina, y después se atiende la letra',
          'Se queda a medias y sigue cuando acabe el de la letra',
          'Se corta y vuelve a empezar desde el principio',
        ],
        segun: 'esta-historia',
        correcta: ([{ estado }]) => {
          if (enCuantosTrozos(estado, 0) === 1) return 0;
          const corrido = estado.diario
            .filter(({ fuente }) => fuente === 0)
            .reduce((suma, { desde, hasta }) => suma + hasta - desde, 0);
          return corrido === (estado.fuentes[0]?.dura ?? 0) ? 1 : 2;
        },
        explicacion: ([{ estado }]) =>
          `Corre en ${enCuantosTrozos(estado, 0)} trozos que suman lo que tenía que durar. Entrar en un manejador desde otro es lo mismo que entrar desde el programa: ocho palabras a la pila y a correr. Por eso la pila llega a tener dos marcos.`,
      },
    },
    {
      id: 'encadenar',
      titulo: 'Dos manejadores seguidos',
      invitacion:
        'El botón pide paso mientras corre el manejador de la letra, y no puede interrumpirlo. Mira qué ocurre en medio en cada historia.',
      configuracion: encadenados,
      comparar: {
        rotulos: ['Encadenando', 'Sin encadenar'],
        configuracion: { ...encadenados, ahorra: false },
      },
      horizonte: 12,
      fotogramas: [1, 3, 5, 7],
      prediccion: {
        pregunta: '¿Cuánto antes empieza el manejador del botón si el procesador encadena?',
        opciones: ['Nada', unidades(ENCADENAR), unidades(APILAR + DESAPILAR - ENCADENAR)],
        segun: 'las-dos-historias',
        correcta: ([con, sin]) => {
          const antes = cuantoAntes(con.estado, sin.estado);
          return antes === 0 ? 0 : antes === ENCADENAR ? 1 : 2;
        },
        explicacion: ([con, sin]) =>
          `Encadenando empieza en el instante ${cuandoEmpieza(con.estado, 1) ?? 0} y sin encadenar, en el ${cuandoEmpieza(sin.estado, 1) ?? 0}. Lo que se ahorra es sacar ocho palabras de la pila para volver a meter las mismas ocho.`,
      },
    },
    {
      id: 'llegar-tarde',
      titulo: 'La urgente llega durante el apilado',
      invitacion:
        'El botón pide paso primero. Mientras el procesador apila, llega una letra, que es más urgente.',
      configuracion: { fuentes: [boton(3, 6), letra(5, 4)], seccion: null, ahorra: true },
      horizonte: 12,
      fotogramas: [1, 2, 3, 5],
      prediccion: {
        pregunta: '¿Qué manejador empieza primero?',
        opciones: ['El del botón, que pidió paso antes', 'El de la letra'],
        segun: 'esta-historia',
        correcta: ([{ estado }]) =>
          (cuandoEmpieza(estado, 0) ?? Infinity) < (cuandoEmpieza(estado, 1) ?? Infinity) ? 0 : 1,
        explicacion: ([{ estado }]) =>
          `La letra empieza en el instante ${cuandoEmpieza(estado, 1) ?? 0} y el botón, en el ${cuandoEmpieza(estado, 0) ?? 0}. Lo que se estaba apilando era el programa, y hacía falta guardarlo entrara quien entrara. En toda la historia se apila ${estado.apilados === 1 ? 'una sola vez' : `${estado.apilados} veces`}.`,
      },
    },
    {
      id: 'seccion',
      titulo: 'Demasiado rato con la puerta cerrada',
      invitacion:
        'Llega una letra cada 20 unidades y el programa cierra las interrupciones durante 34. Mira qué queda apuntado al abrir.',
      configuracion: { fuentes: [letra(10, 4, 20)], seccion: { desde: 5, dura: 34 }, ahorra: true },
      horizonte: 12,
      fotogramas: [1, 2, 3, 6],
      prediccion: {
        pregunta: '¿Cuántas letras se pierden?',
        opciones: ['Ninguna, porque se quedan apuntadas y se atienden al abrir', 'Una', 'Dos'],
        segun: 'esta-historia',
        hastaElHorizonte: true,
        correcta: ([{ estado }]) => Math.min(estado.fuentes[0]?.perdidas ?? 0, 2),
        explicacion: ([{ estado }]) =>
          `Atendidas, ${estado.fuentes[0]?.atendidas ?? 0}. Perdidas, ${estado.fuentes[0]?.perdidas ?? 0}. La primera que llega con la puerta cerrada espera sin problema. La segunda encuentra el bit encendido, y encenderlo otra vez no cambia nada.`,
      },
    },
    {
      id: 'libre',
      titulo: 'Libre',
      invitacion:
        'Cambia prioridades, duraciones y el rato con las interrupciones cerradas. Mientras corre, puedes hacer que una fuente pida paso cuando quieras.',
      configuracion: {
        fuentes: [
          { nombre: 'Reloj', prioridad: 3, primera: 8, cada: 40, dura: 3 },
          letra(15, 4, 25),
          boton(30, 10),
        ],
        seccion: { desde: 10, dura: 6 },
        ahorra: true,
      },
      horizonte: 40,
      fotogramas: [0, 6, 14, 30],
    },
  ],
};

export default registrar(mesaDelCronograma);
