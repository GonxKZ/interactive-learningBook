/**
 * Instrumento «A quién le toca»: una lista de objetos de cuatro clases y una llamada a una función virtual de cada uno. El
 * procesador apuesta a qué función va a saltar antes de saberlo, y se cuenta cuántas veces falla.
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
import { CLASES, NADA, porQuien, recordar, TODAS } from './apostar.ts';
import type { Apuesta, Clase, Recuerdo } from './apostar.ts';
import { poner } from './ordenes.ts';
import type { Orden } from './ordenes.ts';

const ID = 'ins-coste-de-la-llamada-virtual';
export const CUANTOS = 24;
/** Con esta salen tan mezcladas que recordar no sirve de nada. */
const SEMILLA = 18;
const UNO_DE_CADA: readonly Clase[] = Array.from({ length: CUANTOS / TODAS.length }, () => TODAS).flat();

export interface Configuracion {
  readonly orden: Orden;
  readonly apuesta: Apuesta;
}

export interface Llamada {
  /** Por quién había apostado, o `null` si no podía. */
  readonly apostaba: Clase | null;
  readonly acierta: boolean;
}
export interface Estado {
  /** La clase de cada objeto, en el orden de la lista. */
  readonly fila: readonly Clase[];
  readonly apuesta: Apuesta;
  readonly llamadas: readonly Llamada[];
  readonly recuerdo: Recuerdo;
}

export type Accion =
  | { readonly tipo: 'llamar' }
  | { readonly tipo: 'cambiar'; readonly lugar: number }
  | { readonly tipo: 'ordenar'; readonly orden: Orden };

export type Suceso =
  | ({ readonly tipo: 'llamada'; readonly lugar: number; readonly clase: Clase } & Llamada)
  | { readonly tipo: 'cambiado'; readonly lugar: number; readonly clase: Clase }
  | { readonly tipo: 'ordenado'; readonly orden: Orden; readonly movidos: readonly number[] }
  | { readonly tipo: 'ya-se-ha-llamado' }
  | { readonly tipo: 'no-quedan' };

const iniciar = ({ orden, apuesta }: Configuracion): Estado => ({
  fila: poner(orden, UNO_DE_CADA, SEMILLA),
  apuesta,
  llamadas: [],
  recuerdo: NADA,
});

export const fallosDe = ({ llamadas }: Pick<Estado, 'llamadas'>): number =>
  llamadas.filter(({ acierta }) => !acierta).length;

/** Por quién apuesta ahora mismo. Al acabar la lista ya no apuesta. */
export const apuestaDe = ({ fila, apuesta, llamadas, recuerdo }: Estado): Clase | null =>
  llamadas.length < fila.length ? porQuien(apuesta, recuerdo) : null;

interface Hecho {
  readonly estado: Estado;
  readonly sucesos: readonly Suceso[];
}
const nada = (estado: Estado, tipo: 'ya-se-ha-llamado' | 'no-quedan'): Hecho => ({
  estado,
  sucesos: [{ tipo }],
});

function llamar(estado: Estado): Hecho {
  const lugar = estado.llamadas.length;
  const clase = estado.fila[lugar];
  if (clase === undefined) return nada(estado, 'no-quedan');
  const apostaba = apuestaDe(estado);
  const llamada: Llamada = { apostaba, acierta: apostaba === clase };
  return {
    estado: {
      ...estado,
      llamadas: [...estado.llamadas, llamada],
      recuerdo: recordar(estado.recuerdo, clase),
    },
    sucesos: [{ tipo: 'llamada', lugar, clase, ...llamada }],
  };
}

const SIGUIENTE: Readonly<Record<Clase, Clase>> = { 0: 1, 1: 2, 2: 3, 3: 0 };

function reducir(estado: Estado, accion: Accion): Hecho {
  const { fila, llamadas } = estado;
  if (accion.tipo === 'llamar') return llamar(estado);
  if (accion.tipo === 'cambiar') {
    const era = fila[accion.lugar];
    if (era === undefined || accion.lugar < llamadas.length) return nada(estado, 'ya-se-ha-llamado');
    const clase = SIGUIENTE[era];
    return {
      estado: { ...estado, fila: fila.map((una, i) => (i === accion.lugar ? clase : una)) },
      sucesos: [{ tipo: 'cambiado', lugar: accion.lugar, clase }],
    };
  }
  const quedan = fila.slice(llamadas.length);
  if (quedan.length === 0) return nada(estado, 'no-quedan');
  const nueva = [...fila.slice(0, llamadas.length), ...poner(accion.orden, quedan, SEMILLA)];
  const movidos = nueva.flatMap((clase, i) => (clase === fila[i] ? [] : [i]));
  return {
    estado: { ...estado, fila: nueva },
    sucesos: [{ tipo: 'ordenado', orden: accion.orden, movidos }],
  };
}

const COMO: Readonly<Record<Orden, string>> = {
  'al-azar': 'Barajar los que quedan',
  juntas: 'Juntar los de cada clase',
  'por-turno': 'Ponerlos por turno',
};
const HAN_QUEDADO: Readonly<Record<Orden, string>> = {
  'al-azar': 'Los que quedan se mezclan. Son los mismos, en otro orden.',
  juntas: 'Los de cada clase van ahora seguidos. Son los mismos, en otro orden.',
  'por-turno': 'Ahora va uno de cada clase por turno. Son los mismos, en otro orden.',
};

const nombreDe = (clase: Clase): string => `\`${CLASES[clase].nombre}\``;
const funcionDe = (clase: Clase): string => `\`${CLASES[clase].nombre}::valor\``;
export const idDeObjeto = (lugar: number): IdPieza => `lista/objeto-${lugar}`;
export const idDeFuncion = (clase: Clase): IdPieza => `funcion-${clase}`;

function describir(accion: Accion, { fila, llamadas }: Estado): string {
  switch (accion.tipo) {
    case 'llamar':
      return `Llamar a \`valor\` en el objeto ${llamadas.length + 1}`;
    case 'cambiar': {
      const era = fila[accion.lugar];
      return `Cambiar de clase el objeto ${accion.lugar + 1}${era === undefined ? '' : ` a ${nombreDe(SIGUIENTE[era])}`}`;
    }
    case 'ordenar':
      return COMO[accion.orden];
  }
}

function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'llamada': {
      const { lugar, clase, apostaba, acierta } = suceso;
      const quien = `El objeto ${lugar + 1} es un ${nombreDe(clase)}`;
      const piezas: readonly IdPieza[] = [idDeObjeto(lugar), 'apuesta', 'recuerdo', 'fallos'];
      if (acierta)
        return { texto: `${quien}, y es por quien había apostado. Lo que llevaba adelantado vale.`, piezas };
      return {
        texto:
          apostaba === null
            ? `${quien}. Es la primera llamada y no tenía por quién apostar. Ha habido que esperar a leer la tabla.`
            : `${quien}, y el procesador había apostado por ${funcionDe(apostaba)}. Tira lo que llevaba adelantado y empieza por donde es.`,
        piezas,
      };
    }
    case 'cambiado':
      return {
        texto: `El objeto ${suceso.lugar + 1} es ahora un ${nombreDe(suceso.clase)}.`,
        piezas: [idDeObjeto(suceso.lugar)],
      };
    case 'ordenado':
      return suceso.movidos.length === 0
        ? { texto: 'Ya estaban así.' }
        : { texto: HAN_QUEDADO[suceso.orden], piezas: suceso.movidos.map(idDeObjeto) };
    case 'ya-se-ha-llamado':
      return { texto: 'A ese objeto ya se le ha llamado. Cambia uno de los que quedan.' };
    case 'no-quedan':
      return { texto: 'Ya se ha llamado a todos.' };
  }
}

function examinarObjeto(estado: Estado, lugar: number): PiezaViva | null {
  const clase = estado.fila[lugar];
  if (clase === undefined) return null;
  const llamada = estado.llamadas[lugar];
  return {
    id: idDeObjeto(lugar),
    padre: 'lista',
    nombre: `Objeto ${lugar + 1}`,
    valor: `${nombreDe(clase)}${llamada === undefined ? '' : llamada.acierta ? ', acierto' : ', fallo'}`,
    explicacion:
      llamada === undefined
        ? 'En la lista solo hay un puntero a él. De qué clase es se sabe al leer su vptr.'
        : llamada.acierta
          ? 'El procesador había apostado por su función.'
          : 'El procesador había apostado por otra función, o por ninguna.',
    partes: [],
    relaciones: [
      {
        tipo: 'apunta',
        hacia: idDeFuncion(clase),
        explicacion: 'Su vptr lleva a la tabla de su clase, y en la primera posición está esta función.',
      },
    ],
    termino: 'vptr',
  };
}

function examinarApuesta(estado: Estado): PiezaViva {
  const quien = apuestaDe(estado);
  return {
    id: 'apuesta',
    padre: null,
    nombre: 'La apuesta',
    valor: quien === null ? 'nadie' : funcionDe(quien),
    explicacion:
      estado.apuesta === 'la-ultima'
        ? 'A dónde cree que va el salto siguiente. Apuesta por el último sitio al que ha saltado.'
        : 'A dónde cree que va el salto siguiente. Mira los dos últimos saltos y busca a dónde se fue la otra vez que pasó lo mismo. Si no lo recuerda, apuesta por el último.',
    partes: [],
    relaciones:
      quien === null
        ? []
        : [
            {
              tipo: 'apunta',
              hacia: idDeFuncion(quien),
              explicacion: 'Empieza a ejecutarla antes de saber si es esa.',
            },
          ],
  };
}

function examinarRecuerdo({ apuesta, recuerdo }: Estado): PiezaViva {
  const ultima = recuerdo.ultimos.at(-1);
  const parejas = Object.keys(recuerdo.trasCada).length;
  return {
    id: 'recuerdo',
    padre: null,
    nombre: 'Lo que recuerda',
    valor:
      apuesta === 'por-historia'
        ? `${parejas} ${parejas === 1 ? 'pareja' : 'parejas'}, ${recuerdo.ultimos.map(nombreDe).join(' y ') || 'nada todavía'}`
        : ultima === undefined
          ? 'nada'
          : nombreDe(ultima),
    explicacion:
      apuesta === 'por-historia'
        ? 'Los dos últimos sitios a los que ha saltado y, para cada pareja que ha visto, a dónde se fue después. En la tabla, la fila dice el de hace dos, y la columna, el último.'
        : 'Un solo sitio, el último al que ha saltado.',
    partes: [],
    relaciones: [{ tipo: 'alimenta', hacia: 'apuesta', explicacion: 'De aquí sale la apuesta.' }],
  };
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { fila, llamadas } = estado;
  if (id === 'lista')
    return {
      id,
      padre: null,
      nombre: 'La lista',
      valor: `${fila.length} punteros`,
      explicacion:
        'Todos son de tipo `const Nodo*`. A quien recorre la lista le da igual de qué clase es cada uno.',
      partes: fila.map((_, lugar) => idDeObjeto(lugar)),
      relaciones: [],
    };
  if (id === 'apuesta') return examinarApuesta(estado);
  if (id === 'recuerdo') return examinarRecuerdo(estado);
  if (id === 'fallos')
    return {
      id,
      padre: null,
      nombre: 'Los fallos',
      valor: `${fallosDe(estado)} de ${llamadas.length}`,
      explicacion:
        'Las veces que ha tenido que tirar lo adelantado o esperar. Lo que cuesta cada una depende del procesador.',
      partes: [],
      relaciones: [],
    };
  const [, objeto] = /^lista\/objeto-(\d+)$/u.exec(id) ?? [];
  if (objeto !== undefined) return examinarObjeto(estado, Number(objeto));
  const clase = TODAS.find((una) => idDeFuncion(una) === id);
  if (clase === undefined) return null;
  const veces = fila.slice(0, llamadas.length).filter((una) => una === clase).length;
  return {
    id,
    padre: null,
    nombre: funcionDe(clase),
    valor: `devuelve \`${CLASES[clase].hace}\``,
    explicacion: `Su dirección está en la tabla de ${nombreDe(clase)}. Se ha llamado ${veces === 1 ? 'una vez' : `${veces} veces`}.`,
    partes: [],
    relaciones: [],
    termino: 'funcion-virtual',
  };
}

/** Los cambios de clase entre las llamadas que ya se han hecho. */
const cambios = ({ fila, llamadas }: Estado): number =>
  fila.slice(1, Math.max(1, llamadas.length)).filter((clase, i) => clase !== fila[i]).length;

const invariantes: readonly Invariante<Estado>[] = [
  {
    nombre: 'falla una vez al empezar y otra en cada cambio de clase',
    seCumple: (estado) => fallosDe(estado) === cambios(estado) + Math.min(1, estado.llamadas.length),
    exigible: ({ apuesta }) => apuesta === 'la-ultima',
  },
];

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: ID,
  iniciar,
  reducir,
  siguiente: ({ fila, llamadas }) => (llamadas.length < fila.length ? { tipo: 'llamar' } : null),
  describir,
  narrar,
  piezas: () => ['lista', 'apuesta', 'recuerdo', ...TODAS.map(idDeFuncion), 'fallos'],
  examinar,
  invariantes,
};

const ficha: FichaDeMesa = {
  id: ID,
  titulo: 'Adivinar a quién le toca',
  resumen:
    'Cuántas veces falla el procesador al llamar a una función virtual, según cómo estén ordenados los objetos.',
  representa: [
    'Las cuatro clases y el bucle del ejemplo del capítulo.',
    'Un procesador que apuesta por el último destino, como el que simula `cachegrind`, y otro que recuerda los dos últimos.',
  ],
  omite: [
    'Lo que cuesta cada fallo. En un núcleo Zen 4 son entre 11 y 18 ciclos.',
    'Las dos lecturas que hay que hacer para saber a dónde saltar, la del vptr y la de la tabla.',
    'Que un procesador de verdad guarda historias mucho más largas, y mezcladas con las de los demás saltos del programa.',
  ],
  fuentes: [
    { recurso: 'amd-2023-sog-zen4-57647', lugar: '§2.8.1.4, p. 23' },
    { recurso: 'seznec-michaud-2006-tage', lugar: 'p. 2' },
  ],
};

const llamadasDe = ({ llamadas }: Estado): number => llamadas.length;

const escenarios: Mesa<Configuracion, Estado, Accion, Suceso>['escenarios'] = [
  {
    id: 'al-azar',
    titulo: 'Mezclados',
    invitacion:
      'El procesador apuesta por la función a la que saltó la última vez. Avanza de llamada en llamada y mira cuándo acierta.',
    configuracion: { orden: 'al-azar', apuesta: 'la-ultima' },
    horizonte: CUANTOS,
    fotogramas: [0, 1, 6, CUANTOS],
    prediccion: {
      pregunta: '¿Cuántas veces falla, con cuatro clases mezcladas al azar?',
      opciones: ['Casi nunca', 'La mitad de las veces', 'Tres de cada cuatro', 'Siempre'],
      segun: 'esta-historia',
      correcta: ([{ estado }]) => {
        const parte = fallosDe(estado) / llamadasDe(estado);
        const cerca = [0, 0.5, 0.75, 1].map((una) => Math.abs(una - parte));
        return cerca.indexOf(Math.min(...cerca));
      },
      explicacion: ([{ estado }]) =>
        `Falla ${fallosDe(estado)} de ${llamadasDe(estado)}. Con cuatro clases igual de repetidas, la de ahora coincide con la anterior una de cada cuatro veces. En el millón de llamadas del ejemplo fallaron unas 750\u202F000.`,
    },
  },
  {
    id: 'los-mismos-juntos',
    titulo: 'Los mismos, juntos',
    invitacion:
      'Son los mismos objetos y las mismas llamadas. A la derecha se han puesto seguidos los de cada clase.',
    configuracion: { orden: 'al-azar', apuesta: 'la-ultima' },
    comparar: { rotulos: ['Mezclados', 'Juntos'], configuracion: { orden: 'juntas', apuesta: 'la-ultima' } },
    horizonte: CUANTOS,
    fotogramas: [8, CUANTOS],
    prediccion: {
      pregunta: '¿Cuántos fallos quedan al juntar los de cada clase?',
      opciones: ['Los mismos', 'La mitad', 'Uno por clase'],
      segun: 'las-dos-historias',
      correcta: ([mezclados, juntos]) => {
        if (fallosDe(juntos.estado) === TODAS.length) return 2;
        return fallosDe(juntos.estado) === fallosDe(mezclados.estado) ? 0 : 1;
      },
      explicacion: ([mezclados, juntos]) =>
        `Quedan ${fallosDe(juntos.estado)} de los ${fallosDe(mezclados.estado)}. Solo se falla al empezar y en los cambios de clase. En el ejemplo, con un millón de llamadas, bajan de unos 750\u202F000 a 16.`,
    },
  },
  {
    id: 'por-turno',
    titulo: 'Por turno',
    invitacion:
      'Uno de cada clase, siempre en el mismo orden. A la izquierda el procesador recuerda el último salto. A la derecha, qué vino después de cada pareja.',
    configuracion: { orden: 'por-turno', apuesta: 'la-ultima' },
    comparar: {
      rotulos: ['Recuerda el último', 'Recuerda las parejas'],
      configuracion: { orden: 'por-turno', apuesta: 'por-historia' },
    },
    horizonte: CUANTOS,
    fotogramas: [7, CUANTOS],
    prediccion: {
      pregunta: '¿Cuál de los dos deja de fallar?',
      opciones: ['El que recuerda el último', 'El que recuerda parejas', 'Los dos', 'Ninguno'],
      segun: 'las-dos-historias',
      correcta: ([ultimo, parejas]) => {
        const acaba = ({ llamadas }: Estado): boolean => llamadas.slice(-8).every(({ acierta }) => acierta);
        const [deUno, deParejas] = [acaba(ultimo.estado), acaba(parejas.estado)];
        if (deUno) return deParejas ? 2 : 0;
        return deParejas ? 1 : 3;
      },
      explicacion: ([ultimo, parejas]) =>
        `El primero falla ${fallosDe(ultimo.estado)} de ${llamadasDe(ultimo.estado)}. Apuesta por el último sitio, y por turno nunca sale dos veces seguidas el mismo. El otro falla ${fallosDe(parejas.estado)}, mientras ve la vuelta entera por primera vez.`,
    },
  },
  {
    id: 'libre',
    titulo: 'Tu lista',
    invitacion: 'Toca un objeto para cambiarlo de clase, o cambia el orden de los que quedan.',
    configuracion: { orden: 'al-azar', apuesta: 'la-ultima' },
    horizonte: 60,
    fotogramas: [0, 12],
  },
];

export const llamadaVirtual: Mesa<Configuracion, Estado, Accion, Suceso> = { ficha, motor, escenarios };

export default registrar(llamadaVirtual);
