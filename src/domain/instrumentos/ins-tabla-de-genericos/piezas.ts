/** Qué es y cuánto vale cada cosa que se puede señalar. */
import type { PiezaViva } from '../../laboratorios/nucleo/motor.ts';
import { DE, LENGUAJES, esNumero, funcionesPara, laDeClase } from './lenguajes.ts';
import type { Aduana, Lenguaje, Mirada, Pareja, Rastro } from './lenguajes.ts';
import { AL_USARLO, nombreDeLaPareja } from './relato.ts';

export const FASES = ['escrita', 'mirada', 'codigo', 'en-marcha', 'colado', 'usado'] as const;
export type Fase = (typeof FASES)[number];

export interface Estado {
  readonly pareja: Pareja;
  /** Si al final se intenta meter un texto en la primera pila. */
  readonly intruso: boolean;
  readonly fase: Fase;
}

export const haLlegadoA = ({ fase }: Estado, cual: Fase): boolean =>
  FASES.indexOf(fase) >= FASES.indexOf(cual);

type SinId = Omit<PiezaViva, 'id'>;

const MIRADA: Readonly<Record<Mirada, readonly [valor: string, explicacion: string]>> = {
  todo: [
    'comprobado entero',
    'El compilador lee lo que hay dentro de la pila sin saber para qué tipos se va a usar. Si pide algo que no todos tienen, no compila.',
  ],
  'a-medias': [
    'comprobado a medias',
    'El compilador comprueba lo que no depende del tipo. Lo demás lo deja para cuando alguien use la pila.',
  ],
  nada: ['sin comprobar', ''],
};
/** Los dos que no miran lo hacen por razones distintas. */
const SIN_MIRAR: Readonly<Partial<Record<Lenguaje, string>>> = {
  c: 'La macro es un texto que el preprocesador copia. El compilador no la ve hasta que se usa.',
  python:
    'Al leer la clase se comprueba que esté bien escrita. Lo que hace cada línea no se sabe hasta que se ejecuta.',
};

function fuente(estado: Estado, lenguaje: Lenguaje): SinId {
  const [valor, explicacion] = MIRADA[DE[lenguaje].mirada];
  const mirada = haLlegadoA(estado, 'mirada');
  return {
    padre: lenguaje,
    nombre: 'Lo que se escribe',
    valor: `pilas de ${nombreDeLaPareja(estado.pareja, lenguaje)}${mirada ? `, ${valor}` : ''}`,
    explicacion: mirada
      ? explicacion || (SIN_MIRAR[lenguaje] ?? '')
      : 'Una sola pila en el programa, que se usa con dos tipos.',
    partes: [],
    relaciones: [],
  };
}

/** Donde no espera a que alguien la use. */
const LA_ESCRIBE: Readonly<Partial<Record<Lenguaje, string>>> = {
  c: 'El preprocesador la deja escrita donde se pone la macro, aunque luego no la llame nadie.',
};

function explicarElCodigo(lenguaje: Lenguaje, pareja: Pareja): string {
  const { reparto, enSuLugar } = DE[lenguaje];
  if (reparto === 'uno') {
    return `Cada tipo tiene su función, con el tamaño y las instrucciones que le van. ${LA_ESCRIBE[lenguaje] ?? 'El compilador la escribe la primera vez que se usa.'}`;
  }
  if (reparto === 'los-de-clase') {
    const clase = laDeClase(pareja);
    if (clase !== null) {
      const { tipos } = DE[lenguaje];
      const numero = pareja[0] === clase ? pareja[1] : pareja[0];
      return `La máquina virtual hace una función para \`${tipos[numero]}\`, que se guarda entero. La de \`${tipos[clase]}\` vale para cualquier clase, porque de todas se guarda una dirección.`;
    }
    return esNumero(pareja[0])
      ? 'La máquina virtual hace una función para cada tipo que se guarda entero, como un número, y solo cuando hace falta.'
      : 'De una clase, la pila guarda siempre una dirección. La misma función sirve para todas.';
  }
  if (enSuLugar === 'Object') {
    return 'El compilador ha comprobado los tipos y después los ha borrado. Donde ponía `T` pone `Object`, y todo lo que se guarda es una dirección.';
  }
  return enSuLugar === null
    ? 'Es JavaScript. Donde había un tipo no hay nada.'
    : 'Es la misma función para todo. La `T` sigue escrita al lado del parámetro, y nadie la consulta.';
}

function codigo(estado: Estado, lenguaje: Lenguaje): SinId {
  return {
    padre: lenguaje,
    nombre: 'El código de `meter`',
    valor: funcionesPara(lenguaje, estado.pareja) === 1 ? 'una función' : 'dos funciones',
    explicacion: explicarElCodigo(lenguaje, estado.pareja),
    partes: [],
    relaciones: haLlegadoA(estado, 'en-marcha')
      ? [
          {
            tipo: 'alimenta',
            hacia: `${lenguaje}/pilas`,
            explicacion: 'Es el código que mete los datos en las pilas.',
          },
        ]
      : [],
  };
}

const EN_MARCHA: Readonly<Record<Rastro, readonly [valor: string, explicacion: string]>> = {
  'en-el-codigo': [
    'solo los datos',
    'La pila no tiene apuntado de qué es. No hace falta, porque solo la toca código que se ha hecho para ese tipo.',
  ],
  'en-la-pila': [
    'los datos y su tipo exacto',
    'Cada pila sabe de qué es, y se le puede preguntar mientras el programa funciona.',
  ],
  'en-una-nota': [
    'los datos y una nota',
    'La pila es de la clase `Pila`, a secas. Lo que se puso entre corchetes queda apuntado en `__orig_class__`, y nadie comprueba que sea verdad.',
  ],
  'en-ningun-sitio': [
    'solo los datos',
    'Las dos pilas son de la misma clase, `Pila`. Mirándolas ya no se puede saber de qué era cada una.',
  ],
};

function pilas(estado: Estado, lenguaje: Lenguaje): SinId {
  const { rastro, aduana } = DE[lenguaje];
  const [valor, explicacion] = EN_MARCHA[rastro];
  const dentro = haLlegadoA(estado, 'colado') && aduana !== 'no-pasa';
  return {
    padre: lenguaje,
    nombre: 'Las dos pilas, en marcha',
    valor: dentro ? `${valor}, y un texto en la primera` : valor,
    explicacion,
    partes: dentro ? [`${lenguaje}/intruso`] : [],
    relaciones: [],
  };
}

const EN_LA_ADUANA: Readonly<Record<Aduana, readonly [valor: string, explicacion: string]>> = {
  'no-pasa': ['no compila', 'El compilador sabe que la pila es de números y no hace el programa.'],
  'pasa-con-aviso': [
    'dentro, con un aviso',
    '`tsc` señala el error, y aun así escribe el JavaScript, que ya no sabe nada de tipos.',
  ],
  pasa: ['dentro', 'Una lista de Python admite cualquier objeto.'],
};

function intruso(estado: Estado, lenguaje: Lenguaje): SinId {
  const { aduana } = DE[lenguaje];
  const [valor, explicacion] = EN_LA_ADUANA[aduana];
  const alUsarlo = haLlegadoA(estado, 'usado') ? AL_USARLO[lenguaje] : undefined;
  return {
    padre: aduana === 'no-pasa' ? lenguaje : `${lenguaje}/pilas`,
    nombre: 'El texto «nueve»',
    valor: alUsarlo === undefined ? valor : `al sumarle 1, \`${alUsarlo}\``,
    explicacion,
    partes: [],
    relaciones: [],
  };
}

function carril(estado: Estado, lenguaje: Lenguaje): SinId {
  const { nombre, aduana } = DE[lenguaje];
  const partes = [`${lenguaje}/fuente`];
  if (haLlegadoA(estado, 'codigo')) partes.push(`${lenguaje}/codigo`);
  if (haLlegadoA(estado, 'en-marcha')) partes.push(`${lenguaje}/pilas`);
  if (haLlegadoA(estado, 'colado') && aduana === 'no-pasa') partes.push(`${lenguaje}/intruso`);
  return {
    padre: null,
    nombre,
    valor: `pilas de ${nombreDeLaPareja(estado.pareja, lenguaje)}`,
    explicacion:
      lenguaje === 'csharp'
        ? 'Lo que se cuenta de C# sale del artículo de 2001 de quienes lo hicieron. Los otros seis se han ejecutado.'
        : 'La misma pila, escrita y ejecutada en este lenguaje.',
    partes,
    relaciones: [],
  };
}

export const piezas = (): readonly string[] => LENGUAJES;

export function examinar(estado: Estado, id: string): PiezaViva | null {
  const [donde, parte] = id.split('/');
  const lenguaje = LENGUAJES.find((uno) => uno === donde);
  if (lenguaje === undefined) return null;
  if (parte === undefined) return { id, ...carril(estado, lenguaje) };
  if (parte === 'fuente') return { id, ...fuente(estado, lenguaje) };
  if (parte === 'codigo' && haLlegadoA(estado, 'codigo')) return { id, ...codigo(estado, lenguaje) };
  if (parte === 'pilas' && haLlegadoA(estado, 'en-marcha')) return { id, ...pilas(estado, lenguaje) };
  if (parte === 'intruso' && haLlegadoA(estado, 'colado')) return { id, ...intruso(estado, lenguaje) };
  return null;
}

export const todasLasPiezas = (estado: Estado): readonly string[] => {
  const bajar = (id: string): readonly string[] => [
    id,
    ...(examinar(estado, id)?.partes ?? []).flatMap((parte) => bajar(parte)),
  ];
  return piezas().flatMap((id) => bajar(id));
};
