/** Qué es y cuánto vale cada cosa que se puede señalar. */
import type { PiezaViva } from '../../laboratorios/nucleo/motor.ts';
import { DATOS, DE_LA_CAJA, disponer, escribirLambda, juzgar, letraDe } from './lambda.ts';
import type { Caja, Captura } from './lambda.ts';
import { bytes, contarDondeQueda, contarSiCabe, contarSiSeAcepta, contarSiSeLleva } from './relato.ts';

export const FASES = ['escrita', 'aceptada', 'medida', 'mirada', 'guardada'] as const;
export type Fase = (typeof FASES)[number] | 'rechazada';

export interface Estado {
  readonly capturas: readonly Captura[];
  readonly caja: Caja;
  readonly fase: Fase;
  /** Las veces que se ha pedido memoria para guardar esta lambda. */
  readonly peticiones: number;
}

export const PREGUNTAS = ['se-acepta', 'cabe', 'se-lleva'] as const;
export type Pregunta = (typeof PREGUNTAS)[number];

const TRAS: Readonly<Record<Pregunta, readonly Fase[]>> = {
  'se-acepta': ['aceptada', 'medida', 'mirada', 'guardada', 'rechazada'],
  cabe: ['medida', 'mirada', 'guardada'],
  'se-lleva': ['mirada', 'guardada'],
};

/** Las preguntas que hace falta hacerse con esta caja y esta lambda. */
export function hacenFalta({ capturas, caja }: Estado): readonly Pregunta[] {
  const { seAcepta, cabe } = juzgar(capturas, caja);
  if (caja === 'prestada' || !seAcepta) return ['se-acepta'];
  return cabe ? PREGUNTAS : ['se-acepta', 'cabe'];
}

/** Si ya se sabe que esa pregunta sobra: porque otra ha dicho que no, o porque la caja no se queda con nada. */
export const yaSobra = (estado: Estado, pregunta: Pregunta): boolean => {
  const ultima = hacenFalta(estado).at(-1);
  return !hacenFalta(estado).includes(pregunta) && ultima !== undefined && TRAS[ultima].includes(estado.fase);
};

/** `null` si todavía no se ha llegado a ella o no hace falta. */
export function respuestaDe(estado: Estado, pregunta: Pregunta): boolean | null {
  if (!hacenFalta(estado).includes(pregunta) || !TRAS[pregunta].includes(estado.fase)) return null;
  const { seAcepta, cabe, seLleva } = juzgar(estado.capturas, estado.caja);
  return { 'se-acepta': seAcepta, cabe, 'se-lleva': seLleva }[pregunta];
}

/** Dónde está la lambda ahora. */
export const dondeEsta = ({ fase, capturas, caja }: Estado): 'suelta' | 'hueco' | 'bloque' => {
  if (fase !== 'guardada') return 'suelta';
  const { destino } = juzgar(capturas, caja);
  return destino === 'en-el-hueco' ? 'hueco' : destino === 'en-el-monton' ? 'bloque' : 'suelta';
};

type SinId = Omit<PiezaViva, 'id'>;
const SUELTA = { partes: [], relaciones: [] } as const;

function lambda(estado: Estado): SinId {
  const { capturas, fase } = estado;
  const { bytes: mide, sitios, rellenos } = disponer(capturas);
  const padre = { suelta: null, hueco: 'caja/hueco', bloque: 'bloque' }[dondeEsta(estado)];
  return {
    padre,
    nombre: 'La lambda',
    valor: `\`${escribirLambda(capturas)}\`, ${bytes(mide)}`,
    explicacion:
      capturas.length === 0
        ? 'No se acuerda de nada. Mide un byte porque ningún objeto puede medir cero.'
        : 'El compilador hace una clase con un dato por cada cosa que hay entre los corchetes, en el mismo orden.',
    cifras: [{ nombre: 'Tamaño', valor: bytes(mide), categoria: 'abi' }],
    partes: [
      ...sitios.map((_, lugar) => `lambda/${String(lugar)}`),
      ...rellenos.map(({ desde }) => `lambda/relleno-${String(desde)}`),
    ],
    relaciones:
      fase === 'guardada'
        ? []
        : [{ tipo: 'alimenta', hacia: 'caja', explicacion: 'Es lo que se quiere guardar en ella.' }],
  };
}

const QUE_SE_COPIA = {
  'los-bytes': 'Se copia copiando sus bytes.',
  'su-constructor': 'Para copiarlo hay que llamar a su constructor.',
  'no-se-puede': 'No se puede copiar. Solo se puede mover.',
} as const;

const QUE_GUARDA: Readonly<Record<Captura, string>> = {
  entero: 'Una copia de un entero de 4 bytes.',
  largo: 'Una copia de un entero de 8 bytes.',
  referencia: 'La dirección de una variable de fuera. Mide 8 bytes, sea la variable del tamaño que sea.',
  texto: 'Una copia de un texto. En la biblioteca de GCC, el objeto mide 32 bytes aunque el texto sea corto.',
  compartido: 'Dos direcciones, la del objeto y la de la cuenta de dueños.',
  unico: 'La dirección de un objeto del que esta lambda es la única dueña.',
};

function dato(estado: Estado, lugar: number): SinId | null {
  const captura = estado.capturas[lugar];
  const sitio = disponer(estado.capturas).sitios[lugar];
  if (captura === undefined || sitio === undefined) return null;
  const { tipo, copia } = DATOS[captura];
  const ultimo = sitio.desde + sitio.bytes - 1;
  return {
    padre: 'lambda',
    nombre: `\`${letraDe(lugar)}\``,
    valor: `${tipo}, bytes ${String(sitio.desde)} a ${String(ultimo)}`,
    explicacion: `${QUE_GUARDA[captura]} ${QUE_SE_COPIA[copia]}`,
    ...SUELTA,
  };
}

function relleno(estado: Estado, desde: number): SinId | null {
  const { sitios, rellenos } = disponer(estado.capturas);
  const suyo = rellenos.find((hueco) => hueco.desde === desde);
  if (suyo === undefined) return null;
  const delante = sitios.findIndex((sitio) => sitio.desde + sitio.bytes === desde);
  return {
    padre: 'lambda',
    ...(delante === -1
      ? { nombre: 'Un byte de nadie', explicacion: 'El byte que ocupa un objeto vacío.' }
      : {
          // Con la letra: al quitar una captura el relleno cambia de sitio, y con el mismo nombre parecería el de antes.
          nombre: `Relleno detrás de \`${letraDe(delante)}\``,
          explicacion:
            'No es de nadie. Está para que lo que viene detrás empiece en una dirección que sea múltiplo de su alineación.',
        }),
    valor: bytes(suyo.bytes),
    ...SUELTA,
  };
}

const conHueco = (caja: Caja): boolean => caja !== 'prestada';

function caja({ caja: cual }: Estado): SinId {
  const { nombre, mide, hueco } = DE_LA_CAJA[cual];
  return {
    padre: null,
    nombre: `\`${nombre}\``,
    valor: bytes(mide),
    explicacion: conHueco(cual)
      ? `Mide lo mismo guarde lo que guarde. Tiene un hueco de ${bytes(hueco)} y dos direcciones de funciones.`
      : 'Son dos direcciones, la de la lambda y la de una función que sabe llamarla.',
    cifras: [{ nombre: 'Tamaño', valor: bytes(mide), categoria: 'implementacion' }],
    partes: conHueco(cual) ? ['caja/hueco', 'caja/gestor', 'caja/llamar'] : ['caja/hueco', 'caja/llamar'],
    relaciones: [],
  };
}

function hueco(estado: Estado): SinId {
  const donde = dondeEsta(estado);
  const apunta = estado.fase === 'guardada' && donde !== 'hueco';
  return {
    padre: 'caja',
    nombre: conHueco(estado.caja) ? 'El hueco' : 'La dirección del objeto',
    valor: apunta
      ? donde === 'bloque'
        ? 'la dirección del bloque'
        : 'la dirección de la lambda'
      : donde === 'hueco'
        ? 'la lambda entera'
        : 'vacío',
    explicacion: conHueco(estado.caja)
      ? 'El sitio que la caja reserva dentro de ella. Guarda la lambda si cabe y se puede mudar ahí, y si no, su dirección.'
      : 'Aquí nunca va la lambda, solo dónde está.',
    partes: donde === 'hueco' ? ['lambda'] : [],
    relaciones: apunta
      ? [
          {
            tipo: 'apunta',
            hacia: donde === 'bloque' ? 'bloque' : 'lambda',
            explicacion: 'Por aquí se llega al objeto para llamarlo.',
          },
        ]
      : [],
  };
}

function funcionDeLaCaja(estado: Estado, cual: 'gestor' | 'llamar'): SinId {
  const puesta = estado.fase === 'guardada';
  const guardar =
    estado.caja === 'function'
      ? 'Copia y destruye la lambda. La ha escrito el compilador para este tipo de lambda.'
      : 'Mueve y destruye la lambda. La ha escrito el compilador para este tipo de lambda.';
  return {
    padre: 'caja',
    nombre: cual === 'gestor' ? 'La función que la cuida' : 'La función que la llama',
    valor: puesta ? 'una dirección' : 'nada todavía',
    explicacion:
      cual === 'gestor'
        ? guardar
        : `Sabe qué hay en el hueco y lo llama. ${
            conHueco(estado.caja)
              ? 'Esta y la que la cuida son las que recuerdan qué lambda era.'
              : 'Es lo único que recuerda qué lambda era.'
          }`,
    partes: [],
    relaciones: puesta
      ? [{ tipo: 'controla', hacia: 'lambda', explicacion: 'Está hecha para ella y para ninguna otra.' }]
      : [],
  };
}

/** Qué pasa con el bloque cuando a la caja le pasa algo. */
const DEL_BLOQUE: Readonly<Record<Caja, string>> = {
  function: 'Se devuelve cuando se destruye la caja, y al copiar la caja se pide otro.',
  'solo-mover':
    'Se devuelve cuando se destruye la caja. Si la caja se mueve a otra, el bloque se queda donde está y pasa a ser de la otra.',
  prestada: '',
};

function bloque(estado: Estado): SinId | null {
  if (dondeEsta(estado) !== 'bloque') return null;
  return {
    padre: null,
    nombre: 'Un bloque del montón',
    valor: bytes(disponer(estado.capturas).bytes),
    explicacion: `Memoria pedida con \`new\`. ${DEL_BLOQUE[estado.caja]}`,
    partes: ['lambda'],
    relaciones: [],
  };
}

const LO_QUE_PREGUNTA: Readonly<Record<Pregunta, string>> = {
  'se-acepta': '¿Se acepta?',
  cabe: '¿Cabe en el hueco?',
  'se-lleva': '¿Se puede mudar ahí?',
};

const LO_QUE_RESPONDE: Readonly<Record<Pregunta, (estado: Estado) => string>> = {
  'se-acepta': contarSiSeAcepta,
  cabe: contarSiCabe,
  'se-lleva': contarSiSeLleva,
};

function pregunta(estado: Estado, cual: Pregunta): SinId {
  const respuesta = respuestaDe(estado, cual);
  return {
    padre: 'preguntas',
    nombre: LO_QUE_PREGUNTA[cual],
    valor:
      respuesta === null
        ? yaSobra(estado, cual)
          ? 'no hace falta'
          : 'aún no se sabe'
        : respuesta
          ? 'sí'
          : 'no',
    explicacion:
      respuesta === null
        ? 'La contesta la biblioteca al compilar, porque el tipo de la lambda ya se conoce.'
        : LO_QUE_RESPONDE[cual](estado),
    ...SUELTA,
  };
}

function cuenta(estado: Estado): SinId {
  return {
    padre: null,
    nombre: 'Peticiones de memoria',
    valor: estado.fase === 'rechazada' ? 'no compila' : String(estado.peticiones),
    explicacion:
      estado.fase === 'guardada' || estado.fase === 'rechazada'
        ? contarDondeQueda(estado)
        : 'Cuántas veces se ha pedido memoria al montón para guardar la lambda.',
    ...SUELTA,
  };
}

function sinId(estado: Estado, id: string): SinId | null {
  if (id === 'lambda') return lambda(estado);
  if (id === 'caja') return caja(estado);
  if (id === 'caja/hueco') return hueco(estado);
  if (id === 'caja/llamar') return funcionDeLaCaja(estado, 'llamar');
  if (id === 'caja/gestor') return conHueco(estado.caja) ? funcionDeLaCaja(estado, 'gestor') : null;
  if (id === 'bloque') return bloque(estado);
  if (id === 'cuenta') return cuenta(estado);
  if (id === 'preguntas') {
    return {
      padre: null,
      nombre: 'Lo que pregunta la biblioteca',
      valor: `${String(hacenFalta(estado).filter((cual) => respuestaDe(estado, cual) !== null).length)} contestadas`,
      explicacion: 'Se contestan al compilar. Al ejecutar ya se sabe dónde va a ir la lambda.',
      partes: PREGUNTAS.map((cual) => `preguntas/${cual}`),
      relaciones: [],
    };
  }
  const cual = PREGUNTAS.find((una) => id === `preguntas/${una}`);
  if (cual !== undefined) return pregunta(estado, cual);
  const [, deRelleno, lugar] = /^lambda\/(relleno-)?(\d+)$/u.exec(id) ?? [];
  if (lugar === undefined) return null;
  return deRelleno === undefined ? dato(estado, Number(lugar)) : relleno(estado, Number(lugar));
}

export function examinar(estado: Estado, id: string): PiezaViva | null {
  const pieza = sinId(estado, id);
  return pieza === null ? null : { id, ...pieza };
}

export const piezas = (estado: Estado): readonly string[] => [
  ...(dondeEsta(estado) === 'suelta' ? ['lambda'] : []),
  'preguntas',
  'caja',
  ...(dondeEsta(estado) === 'bloque' ? ['bloque'] : []),
  'cuenta',
];

export const todasLasPiezas = (estado: Estado): readonly string[] => {
  const bajar = (id: string): readonly string[] => [
    id,
    ...(examinar(estado, id)?.partes ?? []).flatMap((parte) => bajar(parte)),
  ];
  return piezas(estado).flatMap((id) => bajar(id));
};
