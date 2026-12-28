/** Las piezas: los futuros, la ficha que circula de cada tarea, los sitios por los que pasa y lo que se escribe. */
import type { IdPieza } from '../../compartido/identificadores.ts';
import type { PiezaViva } from '../../laboratorios/nucleo/motor.ts';
import type { Estado, Tarea } from './motor.ts';
import { deQuien } from './textos.ts';

export const idDeFuturo = (numero: number): IdPieza => `futuro-${numero + 1}`;
export const idDeFicha = (numero: number): IdPieza => `ficha-${numero + 1}`;
export const idDeTemporizador = (numero: number): IdPieza => `temporizador-${numero + 1}`;
export const idDeLinea = (lugar: number): IdPieza => `salida/${lugar + 1}`;

const numeros = ({ tareas }: Estado): readonly number[] => tareas.map((_, numero) => numero);
/** Un temporizador existe desde que la tarea llega al `await`. */
const conTemporizador = (estado: Estado): readonly number[] =>
  numeros(estado).filter((numero) => estado.tareas[numero]?.suena !== null);

export const piezas = (estado: Estado): readonly IdPieza[] => [
  ...numeros(estado).map(idDeFuturo),
  'cola',
  'preguntando',
  'tiempo',
  'salida',
];

export const todasLasPiezas = (estado: Estado): readonly IdPieza[] => [
  ...piezas(estado),
  ...numeros(estado).map(idDeFicha),
  ...conTemporizador(estado).map(idDeTemporizador),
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
      'Guarda lo que le hace falta para seguir y no ocupa ningún hilo. No se le vuelve a preguntar hasta que suene su temporizador.',
  },
  acabado: {
    valor: 'acabado',
    explicacion: 'Ha contestado `Ready`. Ya no tiene nada dentro, y no se le puede volver a preguntar.',
  },
  destruido: {
    valor: 'destruido a medias',
    explicacion:
      'Nadie conservaba la tarea, y al destruirla se ha destruido el futuro. Lo que había detrás del `await` no se ejecutará nunca.',
  },
};

function piezaDeFuturo(numero: number, { futuro, preguntas }: Tarea): PiezaViva {
  return {
    id: idDeFuturo(numero),
    padre: null,
    nombre: `El futuro ${deQuien(numero)}`,
    ...FUTURO[futuro],
    cifras: [{ nombre: 'Veces que se le ha preguntado', valor: String(preguntas), categoria: 'observacion' }],
    partes: [],
    relaciones: [],
  };
}

const FICHA: Readonly<
  Record<Exclude<Tarea['ficha'], null>, { readonly valor: string; readonly explicacion: string }>
> = {
  cola: {
    valor: 'en la cola',
    explicacion:
      'Es un `Arc` que señala a la tarea. En la cola quiere decir que hay que preguntarle, porque puede avanzar.',
  },
  preguntando: {
    valor: 'con el ejecutor',
    explicacion:
      'El ejecutor la ha sacado de la cola. Con ella hace el despertador que recibe `poll`, que es otro `Arc` de la misma tarea.',
  },
  temporizador: {
    valor: 'es su despertador',
    explicacion:
      'El temporizador se la ha guardado. Cuando pase el tiempo, su hilo llamará a `wake`, que la mete otra vez en la cola.',
  },
};

function piezaDeFicha(numero: number, { ficha }: Tarea): PiezaViva | null {
  if (ficha === null) return null;
  return {
    id: idDeFicha(numero),
    padre: ficha === 'temporizador' ? idDeTemporizador(numero) : ficha,
    nombre: `La ficha ${deQuien(numero)}`,
    ...FICHA[ficha],
    partes: [],
    relaciones: [
      { tipo: 'apunta', hacia: idDeFuturo(numero), explicacion: 'Mientras exista, el futuro se conserva.' },
    ],
  };
}

function piezaDeTemporizador(estado: Estado, numero: number, tarea: Tarea): PiezaViva | null {
  if (tarea.suena === null) return null;
  const despierta = tarea.ficha === 'temporizador';
  return {
    id: idDeTemporizador(numero),
    padre: 'tiempo',
    nombre: `El temporizador ${deQuien(numero)}`,
    valor: tarea.haSonado ? `ha sonado a los ${tarea.suena} ms` : `suena a los ${tarea.suena} ms`,
    explicacion: tarea.haSonado
      ? 'Su hilo ha despertado a la tarea y ha acabado.'
      : estado.guarda
        ? 'Es un hilo que duerme ese tiempo y después usa el despertador que le han dejado.'
        : 'Es un hilo que duerme ese tiempo. Nadie le ha dejado un despertador, así que cuando acabe no avisará a nadie.',
    partes: despierta ? [idDeFicha(numero)] : [],
    relaciones: [],
  };
}

function piezaDeSitio(estado: Estado, id: 'cola' | 'preguntando' | 'tiempo' | 'salida'): PiezaViva {
  const comun = { id, padre: null, relaciones: [] };
  switch (id) {
    case 'cola': {
      const { length } = estado.cola;
      return {
        ...comun,
        nombre: 'La cola',
        valor: length === 0 ? 'vacía' : `${length} ${length === 1 ? 'tarea' : 'tareas'}`,
        explicacion:
          'Las tareas a las que hay que preguntar. Si está vacía, el ejecutor duerme sin gastar procesador hasta que alguien meta una.',
        partes: estado.cola.map(idDeFicha),
      };
    }
    case 'preguntando': {
      const quien = estado.preguntando;
      return {
        ...comun,
        nombre: 'El ejecutor',
        valor: estado.acabado
          ? 'ha acabado'
          : quien !== null
            ? 'está preguntando'
            : estado.cola.length > 0
              ? 'va a sacar otra'
              : 'duerme',
        explicacion:
          'Saca una tarea de la cola, llama a `poll` y mira qué contesta. Con `Pending` la suelta y pasa a la siguiente.',
        partes: quien === null ? [] : [idDeFicha(quien)],
      };
    }
    case 'tiempo':
      return {
        ...comun,
        nombre: 'El tiempo',
        valor: `${estado.ahora} ms`,
        explicacion:
          'Lo que ha pasado desde que empezó. Preguntar es tan rápido que aquí no cuenta, y solo pasa tiempo mientras el ejecutor duerme.',
        partes: conTemporizador(estado).map(idDeTemporizador),
      };
    case 'salida': {
      const { length } = estado.salida;
      return {
        ...comun,
        nombre: 'Lo que ha escrito',
        valor: length === 0 ? 'nada' : `${length} ${length === 1 ? 'línea' : 'líneas'}`,
        explicacion:
          'Lo que han escrito las tareas con `println!`, en su orden, y al final la línea de `main`.',
        partes: estado.salida.map((_, lugar) => idDeLinea(lugar)),
      };
    }
  }
}

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  if (id === 'cola' || id === 'preguntando' || id === 'tiempo' || id === 'salida')
    return piezaDeSitio(estado, id);
  for (const [numero, tarea] of estado.tareas.entries()) {
    if (id === idDeFuturo(numero)) return piezaDeFuturo(numero, tarea);
    if (id === idDeFicha(numero)) return piezaDeFicha(numero, tarea);
    if (id === idDeTemporizador(numero)) return piezaDeTemporizador(estado, numero, tarea);
  }
  const lugar = estado.salida.findIndex((_, uno) => idDeLinea(uno) === id);
  const texto = estado.salida[lugar];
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
