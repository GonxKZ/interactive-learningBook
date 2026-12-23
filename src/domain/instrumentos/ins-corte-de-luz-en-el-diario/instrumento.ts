/**
 * Instrumento «Un corte de luz a mitad de guardar»: el lector decide qué escritura llega y cuándo se va la
 * corriente, enciende, sigue el repaso bloque a bloque y mira qué ha quedado. Sin diario, con él, y con un disco
 * que cambia el orden.
 */
import type { IdPieza } from '../../compartido/identificadores.ts';
import { registrar } from '../../laboratorios/nucleo/motor.ts';
import type { Escenario, FichaDeMesa, Finales, Invariante } from '../../laboratorios/nucleo/motor.ts';
import { dictaminar, encender, escriturasDe, estaBien, SITIOS } from './disco.ts';
import type { Configuracion, Dictamen, Metodo, Nota, Queja, Repaso, Sitio } from './disco.ts';
import { alternativas, iniciar, reducir, siguiente } from './historia.ts';
import type { Accion, Estado, Suceso } from './historia.ts';
import { examinar, NOMBRES, piezas } from './piezas.ts';

const ID = 'ins-corte-de-luz-en-el-diario';

const NO_PROCEDE = {
  'ya-esta': 'Eso ya está en el disco.',
  'no-la-hay': 'Con esta manera de guardar no se escribe eso.',
  'sin-luz': 'No hay corriente. Enciende primero.',
  'con-luz': 'El disco está encendido.',
  repasando: 'El disco está repasando el diario, y hasta que acabe no se escribe nada nuevo.',
  'nada-que-copiar': 'En el diario no queda nada por copiar.',
  'queda-por-copiar': 'Antes hay que acabar de copiar lo que está en el diario.',
  acabado: 'El corte ya ha pasado. Empieza otra vez para probar otro.',
} as const;

const METODO: Readonly<Record<Metodo, string>> = {
  'sin-diario': 'sin diario',
  'diario-completo': 'con todo apuntado en el diario',
  'metadatos-ordenado': 'con los metadatos en el diario y los datos por delante',
  'metadatos-sin-orden': 'con los metadatos en el diario y los datos cuando toque',
};

const EL_REPASO: Readonly<Record<Exclude<Repaso, 'repetido'>, string>> = {
  'no-hay': 'Este disco no tiene diario, así que se queda como lo dejó el corte.',
  vacio: 'En el diario no hay ninguna lista. No se toca nada.',
  'sin-confirmar': 'En el diario hay algo apuntado y sin confirmar. Se descarta entero.',
  'no-cuadra': 'La confirmación está, pero la suma no cuadra con las copias. Se descarta entero.',
};

const LO_QUE_SALE: Readonly<Record<Nota, string>> = {
  antigua: 'Se abre la nota y sale la de antes, entera.',
  nueva: 'Se abre la nota y sale la nueva, entera.',
  'con-la-carta': 'Se abre la nota y sale la de antes. Detrás viene la carta que borró otra persona.',
  'con-ceros': 'Se abre la nota y sale la de antes. Detrás viene un bloque de ceros.',
  ilegible: 'La nota no se puede abrir, porque su inodo está a ceros.',
};

const LO_QUE_ENCUENTRA: Readonly<Record<Queja, string>> = {
  ninguna: 'no encuentra nada raro',
  'bloque-perdido': 'encuentra un bloque ocupado que no es de ningún archivo',
  'bloque-sin-marcar': 'encuentra un bloque en uso que figura como libre',
  'mapa-borrado': 'encuentra el mapa de libres a ceros',
  'inodo-borrado': 'encuentra un nombre que lleva a un inodo a ceros',
};

/** Lo que va del diario a su sitio. */
const LO_COPIADO: Readonly<Record<Sitio, string>> = {
  mapa: 'El mapa de libres',
  inodo: 'El inodo de la nota',
  datos: 'El texto nuevo',
};

const bloques = (cuantos: number): string =>
  ({ 1: 'un bloque', 2: 'dos bloques', 3: 'tres bloques' })[cuantos] ?? `${cuantos} bloques`;

function contarCopia({ sitio, antes, despues }: Extract<Suceso, { readonly tipo: 'copia' }>): string {
  if (despues === 'ceros')
    return `${NOMBRES[`copia-${sitio}`]} no llegó al diario. En su hueco hay ceros, y eso es lo que se copia.`;
  return antes === despues
    ? `${LO_COPIADO[sitio]} ya había llegado a su sitio. Se copia otra vez y queda igual.`
    : `${LO_COPIADO[sitio]} no había llegado a su sitio. Se copia ahora desde el diario.`;
}

function contarOtroCorte({
  copiados,
  faltan,
}: Extract<Suceso, { readonly tipo: 'corte-en-el-repaso' }>): string {
  if (copiados + faltan === 0)
    return 'Se va la luz otra vez. No se estaba escribiendo nada, así que da igual.';
  const cuanto = copiados === 0 ? 'antes de copiar nada' : `con ${bloques(copiados)} ya en su sitio`;
  return `Se va la luz otra vez, ${cuanto}. El diario sigue igual, así que el repaso volverá a empezar.`;
}

function contar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'llega': {
      const { faltan } = suceso;
      const resto = faltan === 0 ? 'Era la última' : faltan === 1 ? 'Falta una' : `Faltan ${faltan}`;
      return `${NOMBRES[suceso.escritura]} llega al disco. ${resto}.`;
    }
    case 'corte': {
      const { llegadas, perdidas } = suceso;
      const escritas =
        llegadas === 0
          ? 'No había llegado nada'
          : llegadas === 1
            ? 'Ha llegado una'
            : `Han llegado ${llegadas}`;
      const resto =
        perdidas === 0 ? 'no se pierde ninguna' : perdidas === 1 ? 'se pierde una' : `se pierden ${perdidas}`;
      return `Se va la luz. ${escritas}, y ${resto}.`;
    }
    case 'corte-en-el-repaso':
      return contarOtroCorte(suceso);
    case 'repaso':
      return suceso.repaso === 'repetido'
        ? `El diario tiene un cambio confirmado. Hay que copiar ${bloques(suceso.porCopiar)} a su sitio, hayan llegado antes o no.`
        : EL_REPASO[suceso.repaso];
    case 'copia':
      return contarCopia(suceso);
    case 'dictamen':
      return `${LO_QUE_SALE[suceso.dictamen.nota]} Al revisar el disco, \`fsck\` ${LO_QUE_ENCUENTRA[suceso.dictamen.queja]}.`;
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
      return ['memoria', `memoria/${suceso.escritura}`, suceso.escritura];
    case 'tiene-que-esperar':
      return [`memoria/${suceso.escritura}`];
    case 'corte':
      // Si ya había llegado todo, en la memoria no quedaba nada, y la nota se podía leer.
      return suceso.perdidas > 0 ? ['disco', 'memoria'] : ['disco', 'nota', 'revision'];
    case 'corte-en-el-repaso':
    case 'no-procede':
      return ['disco'];
    case 'repaso':
      return suceso.repaso === 'no-hay' ? ['disco'] : ['disco', 'diario'];
    case 'copia':
      return ['disco', `copia-${suceso.sitio}`, suceso.sitio];
    case 'dictamen':
      return ['nota', 'revision'];
    case 'empieza':
      return [];
  }
}

function describir(accion: Accion, estado: Estado): string {
  switch (accion.tipo) {
    case 'llega':
      return `Que llegue ${NOMBRES[accion.escritura].toLowerCase()}`;
    case 'cortar':
      return estado.fase.tipo === 'repasando' ? 'Cortar la luz otra vez' : 'Cortar la luz';
    case 'encender':
      return 'Encender';
    case 'copiar': {
      const sitio = estado.fase.tipo === 'repasando' ? estado.fase.faltan[0] : undefined;
      return sitio === undefined
        ? 'Copiar un bloque del diario'
        : `Copiar ${NOMBRES[sitio].toLowerCase()} desde el diario`;
    }
    case 'mirar':
      return 'Abrir la nota';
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
    nombre: 'por muchas veces que se vaya la luz en pleno repaso, al final queda lo mismo',
    seCumple: ({ configuracion, llegadas, fase }) => {
      if (fase.tipo !== 'encendido') return true;
      const { disco } = encender(configuracion, llegadas);
      return SITIOS.every((sitio) => fase.disco[sitio] === disco[sitio]);
    },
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
    'El repaso del diario al encender, bloque a bloque, con suma de comprobación o sin ella. También se puede ir la luz a mitad.',
  ],
  omite: [
    'Lo que hubiera antes en el diario. Aquí está recién estrenado, y en el hueco de una copia que no llega hay ceros. En uno usado habría un trozo de otro cambio.',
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
    horizonte: 12,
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
    horizonte: 20,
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
    horizonte: 20,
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
    horizonte: 20,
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
    horizonte: 20,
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
    horizonte: 20,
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
    horizonte: 20,
    fotogramas: [0],
  },
];

export const instrumento = { ficha, motor, escenarios } as const;

export default registrar(instrumento);
