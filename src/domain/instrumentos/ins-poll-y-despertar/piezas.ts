/** Las piezas: los futuros, la cola con sus turnos, el ejecutor, los temporizadores con su despertador y la salida. */
import type { IdPieza } from '../../compartido/identificadores.ts';
import type { PiezaViva } from '../../laboratorios/nucleo/motor.ts';
import { duermeParaSiempre } from './ejecutor.ts';
import type { Estado, Tarea, Turno } from './ejecutor.ts';
import { deQuien } from './textos.ts';

export const idDeFuturo = (numero: number): IdPieza => `futuro-${numero + 1}`;
export const idDeTurno = ({ numero }: Turno): IdPieza => `turno-${numero}`;
export const idDeTemporizador = (numero: number): IdPieza => `temporizador-${numero + 1}`;
export const idDeDespertador = (numero: number): IdPieza => `despertador-${numero + 1}`;
export const idDeLinea = (lugar: number): IdPieza => `salida/${lugar + 1}`;

const lasQue = ({ tareas }: Estado, cumplen: (tarea: Tarea) => boolean): readonly number[] =>
  tareas.flatMap((tarea, numero) => (cumplen(tarea) ? [numero] : []));
/** Un temporizador existe desde que la tarea llega al `await`. */
const conTemporizador = (estado: Estado): readonly number[] => lasQue(estado, ({ suena }) => suena !== null);

const SITIOS = ['cola', 'ejecutor', 'tiempo', 'salida'] as const;
type Sitio = (typeof SITIOS)[number];

export const piezas = (estado: Estado): readonly IdPieza[] => [
  ...estado.tareas.map((_, numero) => idDeFuturo(numero)),
  ...SITIOS,
];

export const todasLasPiezas = (estado: Estado): readonly IdPieza[] => [
  ...piezas(estado),
  ...[...estado.cola, ...(estado.atiende === null ? [] : [estado.atiende])].map(idDeTurno),
  ...conTemporizador(estado).map(idDeTemporizador),
  ...lasQue(estado, ({ conDespertador }) => conDespertador).map(idDeDespertador),
  ...estado.salida.map((_, lugar) => idDeLinea(lugar)),
];

const FUTURO: Readonly<Record<Tarea['futuro'], { readonly valor: string; readonly explicacion: string }>> = {
  'sin-empezar': {
    valor: 'sin empezar',
    explicacion: 'Crear el futuro no ha ejecutado nada. Empezará cuando alguien llame a `poll`.',
  },
  corriendo: {
    valor: 'corriendo',
    explicacion:
      'Alguien ha llamado a `poll`. Ejecuta la función hasta el siguiente `await` que no esté listo, o hasta el final.',
  },
  esperando: {
    valor: 'parado en el `await`',
    explicacion:
      'Guarda lo que le hace falta para seguir y no ocupa ningún hilo. Solo se le volverá a preguntar si alguien usa su despertador.',
  },
  acabado: {
    valor: 'acabado',
    explicacion: 'Ha contestado `Ready` y ya no tiene nada dentro. Un turno que llegue ahora no hace nada.',
  },
};

const piezaDeFuturo = (numero: number, { futuro, preguntas }: Tarea): PiezaViva => ({
  id: idDeFuturo(numero),
  padre: null,
  nombre: `El futuro ${deQuien(numero)}`,
  ...FUTURO[futuro],
  cifras: [{ nombre: 'Veces que se le ha preguntado', valor: String(preguntas), categoria: 'observacion' }],
  partes: [],
  relaciones: [],
});

function piezaDeTurno(turno: Turno, padre: Sitio): PiezaViva {
  return {
    id: idDeTurno(turno),
    padre,
    nombre: `El turno ${turno.numero}, ${deQuien(turno.tarea)}`,
    valor: padre === 'cola' ? 'en la cola' : 'lo atiende el ejecutor',
    explicacion:
      'Es una pregunta pendiente. No quiere decir que la tarea pueda seguir, sino que alguien ha avisado de que quizá pueda.',
    partes: [],
    relaciones: [{ tipo: 'apunta', hacia: idDeFuturo(turno.tarea), explicacion: 'Es a quien se pregunta.' }],
  };
}

function piezaDeTemporizador(numero: number, tarea: Tarea): PiezaViva | null {
  if (tarea.suena === null) return null;
  return {
    id: idDeTemporizador(numero),
    padre: 'tiempo',
    nombre: `El temporizador ${deQuien(numero)}`,
    valor: tarea.haSonado ? `ha sonado a los ${tarea.suena} ms` : `suena a los ${tarea.suena} ms`,
    explicacion: tarea.seLoGuarda
      ? 'Es un hilo que duerme ese tiempo y después usa el despertador que le han dejado.'
      : 'Es un hilo que duerme ese tiempo. Nadie le ha dejado un despertador, así que al acabar no avisa a nadie.',
    partes: tarea.conDespertador ? [idDeDespertador(numero)] : [],
    relaciones: [],
  };
}

const piezaDeDespertador = (numero: number, { conDespertador }: Tarea): PiezaViva | null =>
  conDespertador
    ? {
        id: idDeDespertador(numero),
        padre: idDeTemporizador(numero),
        nombre: `El despertador ${deQuien(numero)}`,
        valor: 'guardado, sin usar',
        explicacion:
          'Llegó dentro del contexto de `poll`. Usarlo no ejecuta nada de la tarea, solo le pide un turno en la cola.',
        partes: [],
        relaciones: [{ tipo: 'apunta', hacia: 'cola', explicacion: 'Al usarlo, entra ahí un turno nuevo.' }],
      }
    : null;

function comoEstaElEjecutor(estado: Estado): string {
  if (estado.acabado) return 'ha acabado';
  if (estado.atiende !== null) return 'está preguntando';
  if (estado.cola.length > 0) return 'va a sacar otro turno';
  return duermeParaSiempre(estado) ? 'duerme para siempre' : 'duerme';
}

const cuantos = (numero: number, uno: string, varios: string, ninguno: string): string =>
  numero === 0 ? ninguno : `${numero} ${numero === 1 ? uno : varios}`;

function piezaDeSitio(estado: Estado, id: Sitio): PiezaViva {
  const comun = { id, padre: null, relaciones: [] };
  switch (id) {
    case 'cola':
      return {
        ...comun,
        nombre: 'La cola',
        valor: cuantos(estado.cola.length, 'turno', 'turnos', 'vacía'),
        explicacion:
          'Cada turno es una pregunta que hay que hacer. Si no hay ninguno, el ejecutor duerme sin gastar procesador hasta que alguien meta uno.',
        partes: estado.cola.map(idDeTurno),
      };
    case 'ejecutor':
      return {
        ...comun,
        nombre: 'El ejecutor',
        valor: comoEstaElEjecutor(estado),
        explicacion:
          'Saca un turno de la cola, llama a `poll` y mira qué contesta la tarea. Con `Pending` la deja y pasa al turno siguiente.',
        partes: estado.atiende === null ? [] : [idDeTurno(estado.atiende)],
      };
    case 'tiempo':
      return {
        ...comun,
        nombre: 'El tiempo',
        valor: `${estado.ahora} ms`,
        explicacion:
          'Lo que ha pasado desde que empezó. Preguntar es tan rápido que aquí no cuenta, y solo pasa tiempo mientras el ejecutor duerme.',
        partes: conTemporizador(estado).map(idDeTemporizador),
      };
    case 'salida':
      return {
        ...comun,
        nombre: 'Lo que ha escrito',
        valor: cuantos(estado.salida.length, 'línea', 'líneas', 'nada'),
        explicacion:
          'Lo que han escrito las tareas con `println!`, en su orden, y al final la línea de `main`.',
        partes: estado.salida.map((_, lugar) => idDeLinea(lugar)),
      };
  }
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const sitio = SITIOS.find((uno) => uno === id);
  if (sitio !== undefined) return piezaDeSitio(estado, sitio);
  for (const [numero, tarea] of estado.tareas.entries()) {
    if (id === idDeFuturo(numero)) return piezaDeFuturo(numero, tarea);
    if (id === idDeTemporizador(numero)) return piezaDeTemporizador(numero, tarea);
    if (id === idDeDespertador(numero)) return piezaDeDespertador(numero, tarea);
  }
  const { atiende, cola, salida } = estado;
  if (atiende !== null && id === idDeTurno(atiende)) return piezaDeTurno(atiende, 'ejecutor');
  const turno = cola.find((uno) => idDeTurno(uno) === id);
  if (turno !== undefined) return piezaDeTurno(turno, 'cola');
  const lugar = salida.findIndex((_, uno) => idDeLinea(uno) === id);
  const texto = salida[lugar];
  if (texto === undefined) return null;
  return {
    id,
    padre: 'salida',
    nombre: `Línea ${lugar + 1}`,
    valor: texto,
    explicacion: 'Ya está escrita. Lo que venga después irá debajo.',
    partes: [],
    relaciones: [],
  };
}
