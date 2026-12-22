/**
 * Instrumento «Un corte de luz a mitad de guardar»: el lector decide qué escritura llega y cuándo se va la
 * corriente, enciende y mira qué ha quedado. Sin diario, con él, y con un disco que cambia el orden.
 */
import type { IdPieza } from '../../compartido/identificadores.ts';
import { registrar } from '../../laboratorios/nucleo/motor.ts';
import type { Escenario, FichaDeMesa, Finales, Invariante } from '../../laboratorios/nucleo/motor.ts';
import { dictaminar, encender, escriturasDe, estaBien } from './disco.ts';
import type { Configuracion, Dictamen, Metodo } from './disco.ts';
import { alternativas, iniciar, reducir, siguiente } from './historia.ts';
import type { Accion, Estado, Suceso } from './historia.ts';
import {
  examinar,
  LO_QUE_DICE_FSCK,
  LO_QUE_HACE_EL_REPASO,
  LO_QUE_SE_LEE,
  NOMBRES,
  piezas,
} from './piezas.ts';

const ID = 'ins-corte-de-luz-en-el-diario';

const NO_PROCEDE = {
  'ya-esta': 'Eso ya está en el disco.',
  'no-la-hay': 'Con esta manera de guardar no se escribe eso.',
  'sin-luz': 'No hay corriente. Enciende primero.',
  'con-luz': 'El disco está encendido.',
  acabado: 'El corte ya ha pasado. Empieza otra vez para probar otro.',
} as const;

const METODO: Readonly<Record<Metodo, string>> = {
  'sin-diario': 'sin diario',
  'diario-completo': 'con todo apuntado en el diario',
  'metadatos-ordenado': 'con los metadatos en el diario y los datos por delante',
  'metadatos-sin-orden': 'con los metadatos en el diario y los datos cuando toque',
};

function contar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'llega': {
      const { faltan } = suceso;
      const resto = faltan === 0 ? 'Era la última' : faltan === 1 ? 'Falta una' : `Faltan ${faltan}`;
      return `${NOMBRES[suceso.escritura]} llega al disco. ${resto}.`;
    }
    case 'corte': {
      const { llegadas, perdidas } = suceso;
      const escritas = llegadas === 0 ? 'No había llegado nada' : `Han llegado ${llegadas}`;
      const resto =
        perdidas === 0 ? 'no se pierde ninguna' : perdidas === 1 ? 'se pierde una' : `se pierden ${perdidas}`;
      return `Se va la luz. ${escritas}, y ${resto}.`;
    }
    case 'repaso':
      return LO_QUE_HACE_EL_REPASO[suceso.repaso];
    case 'dictamen':
      return `En la nota se lee esto. ${LO_QUE_SE_LEE[suceso.dictamen.nota]}. Al revisar el disco, \`fsck\` ${LO_QUE_DICE_FSCK[suceso.dictamen.queja]}.`;
    case 'empieza':
      return `Se añade un bloque a la nota, ${METODO[suceso.configuracion.metodo]}.`;
    case 'tiene-que-esperar':
      return `${NOMBRES[suceso.escritura]} tiene que esperar. El sistema no la manda hasta que lo anterior esté a salvo.`;
    case 'no-procede':
      return NO_PROCEDE[suceso.motivo];
  }
}

function afectadas(suceso: Suceso): readonly IdPieza[] {
  switch (suceso.tipo) {
    case 'llega':
      return ['disco', suceso.escritura];
    case 'tiene-que-esperar':
      return [suceso.escritura];
    case 'corte':
    case 'no-procede':
      return ['disco'];
    case 'repaso':
      return ['disco', ...(suceso.repaso === 'no-hay' ? [] : ['diario']), ...suceso.copiados];
    case 'dictamen':
      return ['nota'];
    case 'empieza':
      return [];
  }
}

function describir(accion: Accion): string {
  switch (accion.tipo) {
    case 'llega':
      return `Que llegue ${NOMBRES[accion.escritura].toLowerCase()}`;
    case 'cortar':
      return 'Cortar la luz';
    case 'encender':
      return 'Encender y mirar';
    case 'empezar':
      return `Empezar otra vez, ${METODO[accion.configuracion.metodo]}`;
  }
}

/** Cómo quedaría todo si la historia acabara aquí. */
function desenlace({ configuracion, llegadas, fase }: Estado): Dictamen {
  return fase.tipo === 'encendido' ? fase.dictamen : dictaminar(encender(configuracion, llegadas).disco);
}

// — Invariantes ———————————————————————————————————————————————————————————————

/** Con estas condiciones el diario cumple lo que promete. */
export const cumpleSiempre = ({
  metodo,
  esperaAntesDeConfirmar,
  esperaAntesDeSuSitio,
  conSuma,
}: Configuracion): boolean =>
  esperaAntesDeSuSitio &&
  ((metodo === 'diario-completo' && (esperaAntesDeConfirmar || conSuma)) ||
    (metodo === 'metadatos-ordenado' && esperaAntesDeConfirmar));

const invariantes: readonly Invariante<Estado>[] = [
  {
    nombre:
      'con el diario bien hecho, un corte deja la nota de antes o la nueva, y el disco sin contradicciones',
    seCumple: (estado) => !cumpleSiempre(estado.configuracion) || estaBien(desenlace(estado)),
  },
  {
    nombre: 'cuando ha llegado todo, la nota es la nueva',
    seCumple: (estado) =>
      estado.llegadas.length < escriturasDe(estado.configuracion).length ||
      desenlace(estado).nota === 'nueva',
  },
  {
    nombre: 'nada llega antes de que termine la tanda anterior',
    seCumple: ({ configuracion, llegadas }) => {
      const escrituras = escriturasDe(configuracion);
      const faltan = escrituras.filter(({ id }) => !llegadas.includes(id));
      return escrituras
        .filter(({ id }) => llegadas.includes(id))
        .every(({ tanda }) => faltan.every((otra) => (tanda ?? 0) <= (otra.tanda ?? Infinity)));
    },
  },
];

const motor = {
  id: ID,
  iniciar,
  reducir,
  siguiente,
  alternativas,
  describir,
  narrar: (suceso: Suceso): { readonly texto: string; readonly piezas: readonly IdPieza[] } => ({
    texto: contar(suceso),
    piezas: afectadas(suceso),
  }),
  piezas,
  examinar,
  invariantes,
} as const;

const OSTEP = '03-libro-2023-ostep-42-file-journaling';

const ficha: FichaDeMesa = {
  id: ID,
  titulo: 'Un corte de luz a mitad de guardar',
  resumen: 'Añade un bloque a una nota, corta la corriente cuando quieras y mira qué queda.',
  representa: [
    'Las tres escrituras que hacen falta para añadir un bloque a un archivo, y las del diario.',
    'La libertad del disco para ordenar lo que tiene pendiente, y las esperas con las que el sistema se la quita.',
    'El repaso del diario al encender, con suma de comprobación o sin ella.',
  ],
  omite: [
    'Las cuentas de bloques libres, que van con el mapa. El disco de verdad las lleva en otros dos bloques.',
    'Que el diario agrupa los cambios de varios segundos y reaprovecha su sitio cuando se llena.',
    'Los programas que llaman a `fsync`. Con esa llamada los datos se escriben antes de seguir, también sin orden.',
  ],
  fuentes: [
    { recurso: OSTEP, lugar: '§42.1, pp. 2-4' },
    { recurso: OSTEP, lugar: '§42.3, pp. 7-16' },
  ],
};

// — Escenas ———————————————————————————————————————————————————————————————————

const con = (metodo: Metodo, cambios: Partial<Configuracion> = {}): Configuracion => ({
  metodo,
  esperaAntesDeConfirmar: true,
  esperaAntesDeSuSitio: true,
  conSuma: false,
  ...cambios,
});

const dictamenes = (finales: Finales<Estado>): readonly Dictamen[] =>
  finales.map(({ estado }) => desenlace(estado));

const PEORES = [
  'La nota de antes, sin lo nuevo',
  'La nota de antes y un bloque de ceros',
  'La nota de antes y la carta de otra persona',
] as const;

function loPeorSinAviso(finales: Finales<Estado>): number {
  const notas = dictamenes(finales)
    .filter(({ queja }) => queja === 'ninguna')
    .map(({ nota }) => nota);
  if (notas.includes('con-la-carta')) return 2;
  return notas.includes('con-ceros') ? 1 : 0;
}

const SEGURO = ['No, queda la de antes o la nueva', 'Sí, en algunos cortes', 'Sí, en todos'] as const;

function haySustos(finales: Finales<Estado>): number {
  const malos = dictamenes(finales).filter((dictamen) => !estaBien(dictamen)).length;
  if (malos === 0) return 0;
  return malos === finales.length ? 2 : 1;
}

/** Cada final es una combinación distinta de escrituras que habían llegado, desde ninguna hasta todas. */
const cuantas = (finales: Finales<Estado>, cumple: (dictamen: Dictamen) => boolean): string => {
  const suyas = dictamenes(finales).filter(cumple).length;
  return `${suyas === 1 ? 'una' : suyas} de las ${finales.length} combinaciones de escrituras que pueden haber llegado`;
};
const conLaCarta = ({ nota, queja }: Dictamen): boolean => nota === 'con-la-carta' && queja === 'ninguna';

const PREGUNTA = '¿Hay algún corte que deje la nota mezclada o el disco contradiciéndose?';

const escenarios: readonly [
  Escenario<Configuracion, Estado, Accion>,
  ...Escenario<Configuracion, Estado, Accion>[],
] = [
  {
    id: 'sin-diario',
    titulo: 'Tres escrituras y ningún diario',
    invitacion:
      'Deja que lleguen las que quieras, corta la luz y enciende. En el bloque que va a estrenar la nota había una carta que alguien borró.',
    configuracion: con('sin-diario'),
    horizonte: 6,
    fotogramas: [0, 1, 3],
    prediccion: {
      pregunta: '¿Qué es lo peor que puede quedar en la nota sin que `fsck` encuentre nada raro?',
      opciones: PEORES,
      segun: 'todas-las-historias',
      correcta: loPeorSinAviso,
      explicacion: (finales: Finales<Estado>) =>
        `La carta. Se queda en ${cuantas(finales, conLaCarta)}, la del mapa y el inodo sin los datos. El mapa dice que el bloque está ocupado y el inodo dice que es de la nota, así que están de acuerdo. Nadie apunta qué debería haber dentro.`,
    },
  },
  {
    id: 'con-diario',
    titulo: 'Primero se apunta',
    invitacion:
      'Todo se escribe dos veces, primero en el diario y después en su sitio. Busca un corte que lo estropee.',
    configuracion: con('diario-completo'),
    horizonte: 11,
    fotogramas: [0, 4, 5, 8],
    prediccion: {
      pregunta: PREGUNTA,
      opciones: SEGURO,
      segun: 'todas-las-historias',
      correcta: haySustos,
      explicacion: (finales: Finales<Estado>) =>
        `Ninguno. Salen bien ${cuantas(finales, estaBien)}. Hasta que llega la confirmación, los bloques de siempre no se han tocado. Desde que llega, todo lo necesario está en el diario y se puede repetir las veces que haga falta.`,
    },
  },
  {
    id: 'sin-esperas',
    titulo: 'Un disco que cambia el orden',
    invitacion:
      'Las mismas ocho escrituras, pero el sistema las manda todas a la vez y el disco las hace en el orden que más le conviene.',
    configuracion: con('diario-completo', { esperaAntesDeConfirmar: false, esperaAntesDeSuSitio: false }),
    horizonte: 11,
    fotogramas: [0, 4],
    prediccion: {
      pregunta: PREGUNTA,
      opciones: SEGURO,
      segun: 'todas-las-historias',
      correcta: haySustos,
      explicacion: (finales: Finales<Estado>) =>
        `Sí. Salen mal ${cuantas(finales, (dictamen) => !estaBien(dictamen))}. Si la confirmación adelanta a una copia, al encender se da por bueno un diario con un hueco. Y si el inodo adelanta a la confirmación, su sitio ha cambiado sin que haya nada apuntado que lo respalde.`,
    },
  },
  {
    id: 'con-suma',
    titulo: 'Una confirmación que se puede comprobar',
    invitacion:
      'La confirmación lleva una suma hecha con las copias, y puede viajar con ellas. Solo se espera antes de escribir en su sitio.',
    configuracion: con('diario-completo', { esperaAntesDeConfirmar: false, conSuma: true }),
    horizonte: 11,
    fotogramas: [0, 5],
    prediccion: {
      pregunta: PREGUNTA,
      opciones: SEGURO,
      segun: 'todas-las-historias',
      correcta: haySustos,
      explicacion: (finales: Finales<Estado>) =>
        `Ninguno. Salen bien ${cuantas(finales, estaBien)}. Si falta una copia, la suma no cuadra y lo apuntado se descarta. Se ahorra una espera de las dos.`,
    },
  },
  {
    id: 'solo-metadatos',
    titulo: 'Los datos, una sola vez',
    invitacion:
      'En el diario van el mapa y el inodo. Los datos van derechos a su sitio, y la confirmación los espera.',
    configuracion: con('metadatos-ordenado'),
    horizonte: 10,
    fotogramas: [0, 1, 5],
    prediccion: {
      pregunta: PREGUNTA,
      opciones: SEGURO,
      segun: 'todas-las-historias',
      correcta: haySustos,
      explicacion: (finales: Finales<Estado>) =>
        `Ninguno. Salen bien ${cuantas(finales, estaBien)}. Mientras no está confirmado el inodo, nadie sabe que ese bloque es de la nota, y da igual que se haya escrito ya. Cuando se confirma, los datos llevan un rato allí.`,
    },
  },
  {
    id: 'sin-orden',
    titulo: 'Los datos, cuando toque',
    invitacion: 'Es el mismo diario, pero nadie espera a los datos. Busca la carta.',
    configuracion: con('metadatos-sin-orden'),
    horizonte: 10,
    fotogramas: [0, 4],
    prediccion: {
      pregunta: '¿Qué es lo peor que puede quedar en la nota sin que `fsck` encuentre nada raro?',
      opciones: PEORES,
      segun: 'todas-las-historias',
      correcta: loPeorSinAviso,
      explicacion: (finales: Finales<Estado>) =>
        `La carta otra vez. Se queda en ${cuantas(finales, conLaCarta)}, las que tienen la confirmación y no los datos. El diario mantiene de acuerdo al mapa y al inodo, y de lo que hay dentro del bloque no ha apuntado nada.`,
    },
  },
  {
    id: 'libre',
    titulo: 'A tu manera',
    invitacion: 'Elige qué va al diario, qué esperas hace el sistema y si la confirmación lleva suma.',
    configuracion: con('metadatos-ordenado', { esperaAntesDeConfirmar: false, conSuma: true }),
    horizonte: 11,
    fotogramas: [0],
  },
];

export const instrumento = { ficha, motor, escenarios } as const;

export default registrar(instrumento);
