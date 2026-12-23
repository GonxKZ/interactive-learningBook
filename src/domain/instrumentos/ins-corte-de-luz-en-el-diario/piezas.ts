/** Las piezas que el lector puede señalar: la memoria del disco, el diario, los bloques en su sitio y la nota. */
import type { IdPieza } from '../../compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '../../laboratorios/nucleo/motor.ts';
import {
  dictaminar,
  escriturasDe,
  loQueHay,
  pendientesQuePuedenLlegar,
  porCopiar,
  SITIOS,
  tandaDe,
} from './disco.ts';
import type { Configuracion, Contenido, Dictamen, IdEscritura, Nota, Queja, Repaso, Sitio } from './disco.ts';
import { discoDe } from './historia.ts';
import type { Estado } from './historia.ts';

export const NOMBRES: Readonly<Record<IdEscritura, string>> = {
  lista: 'La lista',
  'copia-mapa': 'La copia del mapa',
  'copia-inodo': 'La copia del inodo',
  'copia-datos': 'La copia de los datos',
  confirmacion: 'La confirmación',
  mapa: 'El mapa de libres',
  inodo: 'El inodo de la nota',
  datos: 'El bloque nuevo',
};

const PARA_QUE: Readonly<Record<Exclude<IdEscritura, Sitio>, string>> = {
  lista: 'Dice a qué bloque del disco va cada una de las copias que siguen.',
  'copia-mapa': 'El mapa como tiene que quedar, con el bloque nuevo ocupado.',
  'copia-inodo': 'El inodo como tiene que quedar, con un bloque más.',
  'copia-datos': 'Lo que se ha escrito en la nota.',
  confirmacion: 'Un bloque que dice que lo anterior está completo. Hasta que no llega, lo apuntado no vale.',
};

interface LoQueHayEnUnSitio {
  readonly valor: string;
  readonly explicacion: string;
}

const EN_SU_SITIO: Readonly<Record<Sitio, Readonly<Record<Contenido, LoQueHayEnUnSitio>>>> = {
  mapa: {
    viejo: {
      valor: 'El bloque nuevo figura como libre',
      explicacion: 'Un bit por bloque. El del bloque nuevo dice que nadie lo está usando.',
    },
    nuevo: {
      valor: 'El bloque nuevo figura como ocupado',
      explicacion: 'Un bit por bloque. El del bloque nuevo dice que ya tiene dueño, y no dice quién.',
    },
    ceros: {
      valor: 'A ceros',
      explicacion: 'Un bit por bloque, y todos a cero. Según este mapa, en el disco no hay nada guardado.',
    },
  },
  inodo: {
    viejo: {
      valor: 'La nota tiene un bloque',
      explicacion: 'La ficha de la nota, con su tamaño y los números de sus bloques. Del nuevo no sabe nada.',
    },
    nuevo: {
      valor: 'La nota tiene dos bloques',
      explicacion:
        'La ficha de la nota, con su tamaño y los números de sus bloques. El segundo es el bloque nuevo.',
    },
    ceros: {
      valor: 'A ceros',
      explicacion: 'Era la ficha de la nota. Ya no dice cuánto ocupa ni dónde está.',
    },
  },
  datos: {
    viejo: {
      valor: 'Una carta borrada',
      explicacion:
        'Está libre, y guarda todavía una carta que alguien borró. Borrar un archivo no lo limpia.',
    },
    nuevo: {
      valor: 'El texto nuevo',
      explicacion: 'Lo que se ha añadido a la nota. Está escrito encima de la carta que había.',
    },
    ceros: {
      valor: 'A ceros',
      explicacion: 'Aquí se ha copiado un hueco del diario. Ni la carta ni el texto nuevo.',
    },
  },
};

/** Cómo ha llegado a un bloque lo que hay en él. */
export type Procedencia = 'como-estaba' | 'llego' | 'del-diario';

export function procedenciaDe(estado: Estado, sitio: Sitio): Procedencia {
  if (discoDe(estado)[sitio] === 'viejo') return 'como-estaba';
  return discoDe(estado)[sitio] === 'nuevo' && estado.llegadas.includes(sitio) ? 'llego' : 'del-diario';
}

const DE_DONDE_SALE: Readonly<Record<Procedencia, string>> = {
  'como-estaba': 'Sigue como estaba.',
  llego: 'Llegó antes de que se fuera la luz.',
  'del-diario': 'Lo ha puesto el repaso del diario.',
};

export const LO_QUE_SE_LEE: Readonly<Record<Nota, string>> = {
  antigua: 'La nota de antes, entera',
  nueva: 'La nota nueva, entera',
  'con-la-carta': 'La nota de antes y, detrás, la carta que borró otra persona',
  'con-ceros': 'La nota de antes y, detrás, un bloque de ceros',
  ilegible: 'Nada, porque su inodo está a ceros',
};

const POR_QUE_SE_LEE: Readonly<Record<Nota, string>> = {
  antigua: 'Su inodo sigue diciendo que tiene un bloque, así que se lee ese y ninguno más.',
  nueva: 'Su inodo dice que tiene dos bloques, y en el segundo está el texto nuevo.',
  'con-la-carta':
    'Su inodo dice que tiene dos bloques. En el segundo no llegó a escribirse nada, y sigue la carta.',
  'con-ceros': 'Su inodo dice que tiene dos bloques. En el segundo se copió un hueco del diario.',
  ilegible: 'Su nombre lleva a un inodo que no dice cuánto ocupa ni dónde están sus bloques.',
};

const LO_QUE_DICE_LA_REVISION: Readonly<Record<Queja, LoQueHayEnUnSitio>> = {
  ninguna: {
    valor: 'Nada raro',
    explicacion:
      '`fsck` compara el mapa con los inodos, y los dos dicen lo mismo. Lo que hay dentro de los bloques no lo mira.',
  },
  'bloque-perdido': {
    valor: 'Un bloque perdido',
    explicacion:
      'El mapa da el bloque nuevo por ocupado y ningún inodo lo menciona. No se puede leer ni volver a usar.',
  },
  'bloque-sin-marcar': {
    valor: 'Un bloque en uso que figura como libre',
    explicacion:
      'El inodo dice que el bloque nuevo es de la nota y el mapa, que está libre. Otro archivo podría quedarse con él.',
  },
  'mapa-borrado': {
    valor: 'El mapa de libres, a ceros',
    explicacion: 'Según el mapa no hay nada ocupado, y los inodos dicen lo contrario.',
  },
  'inodo-borrado': {
    valor: 'Un inodo a ceros',
    explicacion: 'Hay un nombre en un directorio que lleva a una ficha vacía.',
  },
};

const esSitio = (id: IdEscritura): id is Sitio => SITIOS.some((sitio) => sitio === id);

const sitioDeLaCopia = (id: IdEscritura): Sitio | undefined =>
  SITIOS.find((sitio) => id === `copia-${sitio}`);

// — La memoria del disco —————————————————————————————————————————————————————————————————————————

/** Una escritura mientras no ha llegado: está en la memoria del disco, que se borra al irse la luz. */
export type Espera = 'puede' | 'espera' | 'escrita' | 'perdida';

export function esperaDe({ configuracion, llegadas, fase }: Estado, id: IdEscritura): Espera {
  if (llegadas.includes(id)) return 'escrita';
  if (fase.tipo !== 'escribiendo') return 'perdida';
  return pendientesQuePuedenLlegar(escriturasDe(configuracion), llegadas).includes(id) ? 'puede' : 'espera';
}

const EN_ESPERA: Readonly<Record<Espera, LoQueHayEnUnSitio>> = {
  puede: {
    valor: 'Puede llegar ya',
    explicacion: 'El disco la tiene en su memoria. Puede escribirla ahora o dejarla para después.',
  },
  espera: {
    valor: 'Espera',
    explicacion: 'El sistema no se la manda al disco hasta que lo de antes esté a salvo.',
  },
  escrita: { valor: 'Escrita', explicacion: 'Ya está en el disco, y un corte no se la lleva.' },
  perdida: {
    valor: 'Perdida',
    explicacion: 'No había llegado al disco cuando se fue la luz, y nadie la va a mandar otra vez.',
  },
};

const enLaMemoria = (id: IdEscritura): IdPieza => `memoria/${id}`;

function escrituraEnEspera(estado: Estado, id: IdEscritura): PiezaViva {
  const espera = esperaDe(estado, id);
  return {
    id: enLaMemoria(id),
    padre: 'memoria',
    nombre: `${NOMBRES[id]}, en la memoria`,
    ...EN_ESPERA[espera],
    partes: [],
    relaciones:
      espera === 'perdida'
        ? []
        : [
            {
              tipo: 'alimenta',
              hacia: id,
              explicacion:
                espera === 'escrita' ? 'Ahí ha quedado escrita.' : 'Ahí es donde se va a escribir.',
            },
          ],
  };
}

/** Los sitios de la cola en los que el sistema espera a que el disco vacíe su memoria. */
export const BARRERAS = ['barrera-antes', 'barrera-despues'] as const;
export type Barrera = (typeof BARRERAS)[number];

/** La primera escritura que no pasa hasta que se abre la barrera, o `null` si con esta configuración no la hay. */
export function primeraTras(configuracion: Configuracion, barrera: Barrera): IdEscritura | null {
  const escrituras = escriturasDe(configuracion);
  const confirmacion = tandaDe(escrituras, 'confirmacion');
  if (confirmacion === null) return null;
  if (barrera === 'barrera-antes') return confirmacion > 0 ? 'confirmacion' : null;
  return escrituras.find(({ tanda }) => tanda !== null && tanda > confirmacion)?.id ?? null;
}

function barreraViva(estado: Estado, barrera: Barrera): PiezaViva | null {
  const primera = primeraTras(estado.configuracion, barrera);
  if (primera === null) return null;
  const espera = esperaDe(estado, primera);
  const valor = espera === 'espera' ? 'Cerrada' : espera === 'perdida' ? 'Se fue la luz' : 'Abierta';
  const comun = { id: barrera, padre: 'memoria', ingles: 'barrier', valor, partes: [] } as const;
  const pide = 'El sistema le pide al disco que vacíe su memoria, y no manda nada más hasta que contesta.';
  return barrera === 'barrera-antes'
    ? {
        ...comun,
        nombre: 'La barrera de antes de confirmar',
        explicacion: `${pide} Así la confirmación no adelanta a nada de lo que confirma.`,
        relaciones: [
          {
            tipo: 'protege',
            hacia: 'confirmacion',
            explicacion: 'Con la confirmación en el disco, todo lo de antes está también.',
          },
        ],
      }
    : {
        ...comun,
        nombre: 'La barrera de después de confirmar',
        explicacion: `${pide} Así no se toca ningún bloque en su sitio mientras el diario no valga.`,
        relaciones: [
          {
            tipo: 'protege',
            hacia: 'en-su-sitio',
            explicacion: 'Si se queda a medias, en el diario está todo para acabarlo.',
          },
        ],
      };
}

function memoria(estado: Estado): PiezaViva {
  const { configuracion, llegadas, fase } = estado;
  const escrituras = escriturasDe(configuracion);
  const faltan = escrituras.length - llegadas.length;
  const pueden = pendientesQuePuedenLlegar(escrituras, llegadas).map((id) => NOMBRES[id].toLowerCase());
  const cuantas = faltan === 1 ? 'una escritura' : `${faltan} escrituras`;
  let valor = faltan === 0 ? 'Vacía' : `${cuantas.replace(/^u/u, 'U')} sin llegar`;
  let explicacion =
    faltan === 0
      ? 'Todo lo que había que escribir está ya en el disco.'
      : `Lo siguiente puede ser ${new Intl.ListFormat('es', { type: 'disjunction' }).format(pueden)}. Lo elige el disco.`;
  if (fase.tipo !== 'escribiendo') {
    valor = 'Vacía';
    explicacion =
      faltan === 0
        ? 'Se ha borrado al irse la luz, y no tenía nada pendiente.'
        : `Se ha borrado al irse la luz, y con ella ${cuantas} que no ${faltan === 1 ? 'había' : 'habían'} llegado.`;
  }
  return {
    id: 'memoria',
    padre: 'disco',
    nombre: 'La memoria del disco',
    valor,
    explicacion,
    partes: [
      ...escrituras.map(({ id }) => enLaMemoria(id)),
      ...BARRERAS.filter((barrera) => primeraTras(configuracion, barrera) !== null),
    ],
    relaciones: [],
  };
}

// — El disco —————————————————————————————————————————————————————————————————————————————————————

function bloqueEnSuSitio(estado: Estado, sitio: Sitio): PiezaViva {
  const contenido = discoDe(estado)[sitio];
  const { valor, explicacion } = EN_SU_SITIO[sitio][contenido];
  const procedencia = procedenciaDe(estado, sitio);
  return {
    id: sitio,
    padre: 'en-su-sitio',
    nombre: NOMBRES[sitio],
    valor,
    explicacion:
      estado.fase.tipo === 'escribiendo' ? explicacion : `${explicacion} ${DE_DONDE_SALE[procedencia]}`,
    partes: [],
    relaciones:
      sitio === 'inodo' && contenido === 'nuevo'
        ? [{ tipo: 'apunta', hacia: 'datos', explicacion: 'Dice que el segundo bloque de la nota es ese.' }]
        : [],
  };
}

function bloqueDelDiario(estado: Estado, id: Exclude<IdEscritura, Sitio>): PiezaViva {
  const { configuracion, llegadas, fase } = estado;
  const llegada = llegadas.includes(id);
  const sitio = sitioDeLaCopia(id);
  const frases = [
    PARA_QUE[id],
    ...(id === 'confirmacion' && configuracion.conSuma
      ? ['Lleva también una suma hecha con las copias.']
      : []),
    ...(llegada || fase.tipo === 'escribiendo' ? [] : ['No llegó, y en su hueco hay ceros.']),
  ];
  return {
    id,
    padre: 'diario',
    nombre: NOMBRES[id],
    valor: llegada ? 'En el disco' : 'Sin llegar',
    explicacion: frases.join(' '),
    partes: [],
    relaciones:
      sitio === undefined
        ? []
        : [{ tipo: 'copia', hacia: sitio, explicacion: 'Es lo que tiene que acabar ahí.' }],
  };
}

const LO_QUE_SE_HACE_CON_EL_DIARIO: Readonly<Record<Exclude<Repaso, 'no-hay'>, LoQueHayEnUnSitio>> = {
  vacio: {
    valor: 'Vacío',
    explicacion: 'Al encender no había ninguna lista, así que no hay nada que repasar.',
  },
  'sin-confirmar': {
    valor: 'Descartado, sin confirmar',
    explicacion: 'Al encender había algo apuntado y ninguna confirmación. Es como si no estuviera.',
  },
  'no-cuadra': {
    valor: 'Descartado, la suma no cuadra',
    explicacion: 'Al encender se ha vuelto a hacer la suma con las copias y ha salido otra. Falta alguna.',
  },
  repetido: {
    valor: 'Confirmado, se repite',
    explicacion: 'Al encender había una confirmación, y cada copia se escribe otra vez en su sitio.',
  },
};

const partesDelDiario = (configuracion: Configuracion): readonly IdEscritura[] =>
  escriturasDe(configuracion)
    .map(({ id }) => id)
    .filter((id) => !esSitio(id));

function diario({ configuracion, llegadas, fase }: Estado): PiezaViva | null {
  const partes = partesDelDiario(configuracion);
  if (partes.length === 0) return null;
  const algo = llegadas.some((id) => !esSitio(id));
  const repaso = fase.tipo === 'repasando' || fase.tipo === 'encendido' ? fase.repaso : 'no-hay';
  return {
    id: 'diario',
    padre: 'disco',
    nombre: 'El diario',
    ...(repaso === 'no-hay'
      ? {
          valor: llegadas.includes('confirmacion') ? 'Confirmado' : algo ? 'A medias' : 'Vacío',
          explicacion: 'Una zona del disco donde se apunta lo que se va a hacer antes de hacerlo.',
        }
      : LO_QUE_SE_HACE_CON_EL_DIARIO[repaso]),
    partes,
    relaciones: [],
  };
}

const enSuSitio: PiezaViva = {
  id: 'en-su-sitio',
  padre: 'disco',
  nombre: 'Cada bloque en su sitio',
  valor: 'Tres bloques',
  explicacion: 'Los tres bloques del disco que cambian al alargar la nota.',
  partes: SITIOS,
  relaciones: [],
};

function valorDelDisco({ configuracion, llegadas, fase }: Estado): string {
  const total = escriturasDe(configuracion).length;
  switch (fase.tipo) {
    case 'escribiendo':
      return llegadas.length === total ? 'Todo escrito' : `${llegadas.length} de ${total} escritas`;
    case 'a-oscuras':
      return `Sin corriente, con ${llegadas.length} de ${total} escritas`;
    case 'repasando': {
      const copias = porCopiar(configuracion, fase.repaso).length;
      return copias === 0
        ? 'Encendido otra vez'
        : `Repasando el diario, ${copias - fase.faltan.length} de ${copias} copiados`;
    }
    case 'encendido':
      return 'Encendido otra vez';
  }
}

const disco = (estado: Estado): PiezaViva => ({
  id: 'disco',
  padre: null,
  nombre: 'El disco',
  valor: valorDelDisco(estado),
  explicacion:
    'Lo que está escrito en él aguanta sin corriente. Lo que tiene en su memoria, no, y desde fuera parece que ya está guardado.',
  partes: ['memoria', ...(partesDelDiario(estado.configuracion).length > 0 ? ['diario'] : []), 'en-su-sitio'],
  relaciones: [],
});

// — Lo que se encuentra quien enciende ——————————————————————————————————————————————————————————

/** Lo que se lee y lo que dice la revisión, cuando ya se puede saber. */
export function dictamenDe({ configuracion, llegadas, fase }: Estado): Dictamen | null {
  if (fase.tipo === 'encendido') return fase.dictamen;
  const todo = fase.tipo === 'escribiendo' && llegadas.length === escriturasDe(configuracion).length;
  return todo ? dictaminar(loQueHay(llegadas)) : null;
}

const TODAVIA_NO = {
  valor: 'Se sabrá al encender',
  explicacion: 'Corta la luz, vuelve a encender y mira qué ha quedado.',
} as const;

function nota(estado: Estado): PiezaViva {
  const dictamen = dictamenDe(estado);
  const porSuInodo: RelacionViva = {
    tipo: 'necesita',
    hacia: 'inodo',
    explicacion: 'Se llega a ella por su inodo.',
  };
  const { inodo } = discoDe(estado);
  return {
    id: 'nota',
    padre: null,
    nombre: 'Lo que se lee en la nota',
    ...(dictamen === null
      ? TODAVIA_NO
      : { valor: LO_QUE_SE_LEE[dictamen.nota], explicacion: POR_QUE_SE_LEE[dictamen.nota] }),
    partes: [],
    relaciones:
      dictamen !== null && inodo === 'nuevo'
        ? [porSuInodo, { tipo: 'necesita', hacia: 'datos', explicacion: 'Su segunda mitad se lee de ahí.' }]
        : [porSuInodo],
  };
}

function revision(estado: Estado): PiezaViva {
  const dictamen = dictamenDe(estado);
  return {
    id: 'revision',
    padre: null,
    nombre: 'Lo que dice la revisión',
    ingles: 'file system check',
    ...(dictamen === null ? TODAVIA_NO : LO_QUE_DICE_LA_REVISION[dictamen.queja]),
    partes: [],
    relaciones: [
      { tipo: 'necesita', hacia: 'mapa', explicacion: 'Mira en él qué bloques figuran como ocupados.' },
      { tipo: 'necesita', hacia: 'inodo', explicacion: 'Mira en él qué bloques dice que son suyos.' },
    ],
  };
}

export const piezas = (): readonly IdPieza[] => ['disco', 'nota', 'revision'];

export function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  switch (id) {
    case 'disco':
      return disco(estado);
    case 'memoria':
      return memoria(estado);
    case 'diario':
      return diario(estado);
    case 'en-su-sitio':
      return enSuSitio;
    case 'nota':
      return nota(estado);
    case 'revision':
      return revision(estado);
    default: {
      const barrera = BARRERAS.find((una) => una === id);
      if (barrera !== undefined) return barreraViva(estado, barrera);
      const sitio = SITIOS.find((uno) => uno === id);
      if (sitio !== undefined) return bloqueEnSuSitio(estado, sitio);
      for (const { id: suya } of escriturasDe(estado.configuracion)) {
        if (enLaMemoria(suya) === id) return escrituraEnEspera(estado, suya);
        if (suya === id && !esSitio(suya)) return bloqueDelDiario(estado, suya);
      }
      return null;
    }
  }
}
