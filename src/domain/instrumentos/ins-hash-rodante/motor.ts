/**
 * Buscar un número de unas cuantas cifras en una fila de cifras, comparando restos. La ventana tapa tantas cifras como
 * tiene el patrón. Al avanzar no se vuelve a leer entera: sale la primera cifra, todo pasa un puesto a la izquierda y
 * entra la nueva, y las tres cosas se hacen con el resto.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';

export interface Configuracion {
  /** Solo cifras. */
  readonly texto: string;
  /** Entre dos y cuatro cifras, y nunca más que el texto. */
  readonly patron: string;
  readonly divisor: number;
}

/** Lo que ha salido al mirar un sitio. */
export type Hallazgo = 'distinto' | 'coincide' | 'falso' | 'esta';

/** Lo que toca hacer ahora. */
export type Fase = 'mirar' | 'comparar' | 'sacar' | 'correr' | 'meter' | 'acabado';

export interface Estado {
  readonly configuracion: Configuracion;
  readonly fase: Fase;
  /** Dónde empieza la ventana, contando desde cero. */
  readonly sitio: number;
  readonly resto: number;
  /** El resto que tenía cada sitio y lo que ha salido al mirarlo. */
  readonly sitios: readonly { readonly resto: number; readonly hallazgo: Hallazgo }[];
  /** Cuántas veces se han comparado las cifras una a una. */
  readonly comparaciones: number;
}

export interface Accion {
  readonly tipo: 'seguir';
}

type Cuenta =
  | { readonly hace: 'mirar'; readonly resto: number; readonly buscado: number }
  | { readonly hace: 'comparar'; readonly esta: boolean }
  | { readonly hace: 'sacar'; readonly cifra: number; readonly peso: number; readonly resto: number }
  | { readonly hace: 'correr'; readonly resto: number }
  | { readonly hace: 'meter'; readonly cifra: number; readonly resto: number };

export type Suceso =
  | (Cuenta & { readonly tipo: 'paso'; readonly acaba: boolean; readonly piezas: readonly IdPieza[] })
  | { readonly tipo: 'acabado' };

export const BASE = 10;

const largo = ({ patron }: Configuracion): number => patron.length;
const cifraEn = ({ texto }: Configuracion, lugar: number): number => Number(texto[lugar] ?? 0);

/** Lo que vale un uno en el primer puesto de la ventana, ya como resto. */
export const pesoDe = (configuracion: Configuracion): number =>
  BASE ** (largo(configuracion) - 1) % configuracion.divisor;

export const buscadoDe = ({ patron, divisor }: Configuracion): number => Number(patron) % divisor;

/** En cuántos sitios cabe la ventana. */
export const cuantosSitios = (configuracion: Configuracion): number =>
  configuracion.texto.length - largo(configuracion) + 1;

/** El número que se lee en la ventana en este momento, también a medio avanzar. */
export function numeroDe({ configuracion, fase, sitio }: Estado): number {
  const { texto } = configuracion;
  const m = largo(configuracion);
  if (fase === 'correr') return Number(texto.slice(sitio + 1, sitio + m));
  if (fase === 'meter') return Number(texto.slice(sitio + 1, sitio + m)) * BASE;
  return Number(texto.slice(sitio, sitio + m));
}

function hacer(estado: Estado): readonly [Estado, Cuenta] {
  const { configuracion, sitio, resto, sitios } = estado;
  const { texto, patron, divisor } = configuracion;
  const ultimo = sitio + 1 === cuantosSitios(configuracion);
  const alFallar: Fase = ultimo ? 'acabado' : 'sacar';
  if (estado.fase === 'mirar') {
    const buscado = buscadoDe(configuracion);
    const coincide = resto === buscado;
    return [
      {
        ...estado,
        fase: coincide ? 'comparar' : alFallar,
        sitios: [...sitios, { resto, hallazgo: coincide ? 'coincide' : 'distinto' }],
      },
      { hace: 'mirar', resto, buscado },
    ];
  }
  if (estado.fase === 'comparar') {
    const esta = texto.slice(sitio, sitio + patron.length) === patron;
    return [
      {
        ...estado,
        fase: esta ? 'acabado' : alFallar,
        sitios: sitios.with(-1, { resto, hallazgo: esta ? 'esta' : 'falso' }),
        comparaciones: estado.comparaciones + 1,
      },
      { hace: 'comparar', esta },
    ];
  }
  if (estado.fase === 'sacar') {
    const cifra = cifraEn(configuracion, sitio);
    const peso = pesoDe(configuracion);
    const queda = (((resto - cifra * peso) % divisor) + divisor) % divisor;
    return [
      { ...estado, fase: 'correr', resto: queda },
      { hace: 'sacar', cifra, peso, resto: queda },
    ];
  }
  if (estado.fase === 'correr') {
    const queda = (resto * BASE) % divisor;
    return [
      { ...estado, fase: 'meter', resto: queda },
      { hace: 'correr', resto: queda },
    ];
  }
  const cifra = cifraEn(configuracion, sitio + patron.length);
  const queda = (resto + cifra) % divisor;
  return [
    { ...estado, fase: 'mirar', sitio: sitio + 1, resto: queda },
    { hace: 'meter', cifra, resto: queda },
  ];
}

export const idDeCifra = (lugar: number): IdPieza => `cifra-${String(lugar)}`;
export const idDeSitio = (lugar: number): IdPieza => `sitio-${String(lugar)}`;

const VALOR_DEL_HALLAZGO: Readonly<Record<Hallazgo, string>> = {
  distinto: 'no coincide',
  coincide: 'coincide',
  falso: 'coincide y no es',
  esta: 'está aquí',
};

const PORQUE_DEL_HALLAZGO: Readonly<Record<Hallazgo, string>> = {
  distinto: 'Con restos distintos los números también lo son, y no hace falta mirar las cifras.',
  coincide: 'Falta comparar las cifras, porque dos números distintos pueden dejar el mismo resto.',
  falso: 'Los dos números dejan el mismo resto. Se han comparado las cifras y no son las mismas.',
  esta: 'Coinciden el resto y las cifras.',
};

/** Lo último que se le ha hecho al resto. */
function porQueVale(estado: Estado): string {
  const { configuracion, fase, sitio, resto } = estado;
  const { divisor } = configuracion;
  if (fase === 'correr') {
    const cifra = cifraEn(configuracion, sitio);
    return `Se ha quitado el ${String(cifra)} de la izquierda, que valía ${String(cifra)} × ${String(pesoDe(configuracion))}. Si da negativo se suma ${String(divisor)} hasta que deje de serlo.`;
  }
  if (fase === 'meter')
    return `Se ha multiplicado por ${String(BASE)}, y se han quitado todos los ${String(divisor)} que cabían.`;
  return `Es lo que sobra al dividir ${String(numeroDe(estado))} entre ${String(divisor)}${sitio === 0 ? '' : ', y ha salido sin leer la ventana entera'}. ${resto === buscadoDe(configuracion) ? 'Es el que se busca.' : 'No es el que se busca.'}`;
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { configuracion, fase, sitio, resto, sitios } = estado;
  const { texto, patron, divisor } = configuracion;
  const comun = { id, padre: null, partes: [], relaciones: [] } as const;
  const m = patron.length;
  if (id === 'numero')
    return {
      ...comun,
      nombre: 'El número de la ventana',
      valor: String(numeroDe(estado)),
      explicacion:
        'Son las cifras de la ventana leídas como un número. El programa no lo guarda. Con un patrón de mil letras no cabría en ningún registro.',
    };
  if (id === 'resto')
    return {
      ...comun,
      nombre: 'El resto de la ventana',
      valor: String(resto),
      explicacion: porQueVale(estado),
      relaciones: [
        {
          tipo: 'describe',
          hacia: 'numero',
          explicacion: `Es lo que sobra al dividirlo entre ${String(divisor)}.`,
        },
      ],
    };
  if (id === 'buscado')
    return {
      ...comun,
      nombre: 'El resto del patrón',
      valor: String(buscadoDe(configuracion)),
      explicacion: `Es lo que sobra al dividir ${patron} entre ${String(divisor)}. Se calcula una vez, antes de empezar.`,
    };
  if (id === 'peso') {
    const peso = pesoDe(configuracion);
    return {
      ...comun,
      nombre: 'Lo que vale la primera cifra',
      valor: String(peso),
      explicacion:
        peso === 0
          ? `Un uno en ese puesto son ${String(BASE ** (m - 1))}, que es múltiplo de ${String(divisor)}. La primera cifra no cambia el resto.`
          : `Un uno en ese puesto son ${String(BASE ** (m - 1))}, y entre ${String(divisor)} sobran ${String(peso)}.`,
    };
  }
  const lugar = Array.from(texto).findIndex((_, i) => id === idDeCifra(i));
  if (lugar >= 0) {
    const primera = fase === 'correr' || fase === 'meter' ? sitio + 1 : sitio;
    const donde = lugar < primera ? 'ya ha salido' : lugar < sitio + m ? 'en la ventana' : 'sin leer';
    return {
      ...comun,
      nombre: `Cifra ${String(lugar + 1)} del texto`,
      valor: `${texto[lugar] ?? ''}, ${donde}`,
      explicacion:
        donde === 'sin leer'
          ? 'La ventana todavía no ha llegado.'
          : donde === 'ya ha salido'
            ? 'Se ha usado dos veces, al entrar y al salir, por mucho que midiera la ventana.'
            : 'Se ha usado una vez, al entrar.',
    };
  }
  const cual = Array.from({ length: cuantosSitios(configuracion) }, (_, i) => idDeSitio(i)).indexOf(id);
  if (cual < 0) return null;
  const suyo = sitios[cual];
  return {
    ...comun,
    nombre: `Sitio ${String(cual + 1)}`,
    valor:
      suyo === undefined ? 'sin mirar' : `resto ${String(suyo.resto)}, ${VALOR_DEL_HALLAZGO[suyo.hallazgo]}`,
    explicacion:
      suyo === undefined ? 'La ventana todavía no se ha parado aquí.' : PORQUE_DEL_HALLAZGO[suyo.hallazgo],
  };
}

const piezas = ({ configuracion }: Estado): readonly IdPieza[] => [
  ...Array.from(configuracion.texto, (_, i) => idDeCifra(i)),
  ...Array.from({ length: cuantosSitios(configuracion) }, (_, i) => idDeSitio(i)),
  'numero',
  'resto',
  'peso',
  'buscado',
];

const siguiente = ({ fase }: Estado): Accion | null => (fase === 'acabado' ? null : { tipo: 'seguir' });

export const falsos = ({ sitios }: Estado): number =>
  sitios.filter(({ hallazgo }) => hallazgo === 'falso').length;

function contar(suceso: Extract<Suceso, { tipo: 'paso' }>): string {
  switch (suceso.hace) {
    case 'mirar':
      return suceso.resto === suceso.buscado
        ? `El resto es ${String(suceso.resto)}, el mismo que el del patrón.`
        : `El resto es ${String(suceso.resto)} y el del patrón, ${String(suceso.buscado)}. Aquí no puede estar.`;
    case 'comparar':
      return suceso.esta
        ? 'Se comparan las cifras y son las mismas. Está aquí.'
        : 'Se comparan las cifras y no son las mismas. Era una coincidencia.';
    case 'sacar':
      return `Sale el ${String(suceso.cifra)}, que valía ${String(suceso.cifra)} × ${String(suceso.peso)}. El resto queda en ${String(suceso.resto)}.`;
    case 'correr':
      return `Todo pasa un puesto a la izquierda, que es multiplicar por ${String(BASE)}. El resto queda en ${String(suceso.resto)}.`;
    case 'meter':
      return `Entra el ${String(suceso.cifra)} por la derecha. El resto queda en ${String(suceso.resto)}.`;
  }
}

const VA_A: Readonly<Record<Fase, string>> = {
  mirar: 'Se compara el resto con el del patrón',
  comparar: 'Se comparan las cifras una a una',
  sacar: 'Sale la primera cifra',
  correr: 'Todo pasa un puesto a la izquierda',
  meter: 'Entra la cifra siguiente',
  acabado: 'Ya ha acabado',
};

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-hash-rodante',
  iniciar: (configuracion) => ({
    configuracion,
    fase: 'mirar',
    sitio: 0,
    resto: Number(configuracion.texto.slice(0, largo(configuracion))) % configuracion.divisor,
    sitios: [],
    comparaciones: 0,
  }),
  reducir: (antes) => {
    if (antes.fase === 'acabado') return { estado: antes, sucesos: [{ tipo: 'acabado' }] };
    const [estado, cuenta] = hacer(antes);
    const cambiadas = piezas(estado).filter((id) => haCambiado(examinar(antes, id), examinar(estado, id)));
    return {
      estado,
      sucesos: [{ ...cuenta, tipo: 'paso', acaba: estado.fase === 'acabado', piezas: cambiadas }],
    };
  },
  siguiente,
  describir: (_, { fase }) => VA_A[fase],
  narrar: (suceso) =>
    suceso.tipo === 'acabado'
      ? { texto: 'La búsqueda ya ha acabado.' }
      : {
          texto: `${contar(suceso)}${suceso.acaba && !(suceso.hace === 'comparar' && suceso.esta) ? ' No quedan más sitios.' : ''}`,
          piezas: suceso.piezas,
        },
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'el resto es siempre el del número de la ventana',
      seCumple: (estado) => estado.resto === numeroDe(estado) % estado.configuracion.divisor,
    },
    {
      nombre: 'no se pasa por alto ninguna aparición',
      seCumple: ({ configuracion: { texto, patron }, sitio, sitios }) =>
        sitios.every(
          ({ hallazgo }, i) =>
            hallazgo === 'coincide' || (hallazgo === 'esta') === texto.startsWith(patron, i),
        ) &&
        (texto.indexOf(patron) < 0 || sitio <= texto.indexOf(patron)),
    },
  ],
};
