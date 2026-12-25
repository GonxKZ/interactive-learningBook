/**
 * Llenar un filtro de Bloom y contar cuánto se equivoca. Primero entran las claves, en ocho tandas. Después se pregunta por
 * mil que no están, de cien en cien. En la escena libre se cambia el número de sitios y queda apuntado lo que da cada uno.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { escritor } from '#dominio/texto/numeros.ts';
import { diceQuiza, formula, PREGUNTAS, preguntaDe, unosCon } from './filtro.ts';
import type { Medidas } from './filtro.ts';

/** Las claves para las que se ha hecho el filtro. De ellas sale cuántos bits tiene. */
export const PREVISTAS = 64;
const TANDAS = 8;
const DE_GOLPE = 100;
/** Hasta cuántos sitios se prueban en la escena libre. */
export const SITIOS_QUE_SE_PRUEBAN = 11;

export interface Configuracion {
  /** Los que tocan a cada una de las previstas. */
  readonly bitsPorClave: number;
  readonly sitios: number;
  /** Las que se meten de verdad. Un múltiplo de ocho. */
  readonly claves: number;
  /** Si se puede probar con otros sitios, y queda apuntado lo que da cada número. */
  readonly seGuardan: boolean;
}

export interface Estado {
  readonly configuracion: Configuracion;
  readonly metidas: number;
  readonly preguntadas: number;
  /** Los números de sitios de los que ya se sabe cuánto fallan, de menor a mayor. */
  readonly probados: readonly number[];
}

export type Accion = { readonly tipo: 'seguir' } | { readonly tipo: 'poner-sitios'; readonly sitios: number };

export type Suceso =
  | {
      readonly tipo: 'mete';
      readonly claves: number;
      /** Los bits que han pedido entre todas y los que han pasado de cero a uno. */
      readonly pedidos: number;
      readonly nuevos: number;
      readonly piezas: readonly IdPieza[];
    }
  | {
      readonly tipo: 'pregunta';
      readonly cuantas: number;
      readonly quizas: number;
      readonly piezas: readonly IdPieza[];
    }
  | {
      readonly tipo: 'cambia';
      readonly sitios: number;
      readonly unaDeCada: number;
      readonly piezas: readonly IdPieza[];
    }
  | { readonly tipo: 'no-cabe'; readonly sitios: number }
  | { readonly tipo: 'acabado' };

export const medidasDe = ({ bitsPorClave, sitios }: Configuracion): Medidas => ({
  bits: bitsPorClave * PREVISTAS,
  sitios,
});

/** Lo que sale de un estado y cuesta sacar: los bits a uno y las preguntas que han engañado al filtro. */
interface Cuenta {
  readonly unos: ReadonlySet<number>;
  readonly falsos: readonly number[];
}
/** Se guarda por estado, porque para una sola ficha se pide muchas veces. */
const cuentas = new WeakMap<Estado, Cuenta>();
function cuentaDe(estado: Estado): Cuenta {
  const hecha = cuentas.get(estado);
  if (hecha !== undefined) return hecha;
  const medidas = medidasDe(estado.configuracion);
  const unos = unosCon(medidas, estado.metidas);
  const falsos = Array.from({ length: estado.preguntadas }, (_, cual) => cual).filter((cual) =>
    diceQuiza(preguntaDe(cual), medidas, unos),
  );
  const cuenta = { unos, falsos };
  cuentas.set(estado, cuenta);
  return cuenta;
}

/** Los bits a uno en este momento. */
export const unosDe = (estado: Estado): ReadonlySet<number> => cuentaDe(estado).unos;

/** Las preguntas que han recibido un «quizá», por su número. */
export const falsosDe = (estado: Estado): readonly number[] => cuentaDe(estado).falsos;

const tasaDe = (configuracion: Configuracion, sitios = configuracion.sitios): number =>
  formula({ ...medidasDe(configuracion), sitios }, configuracion.claves);

/** De cada cuántas que no están falla una, con ese número de sitios. */
export const unaDeCada = (configuracion: Configuracion, sitios = configuracion.sitios): number =>
  Math.round(1 / tasaDe(configuracion, sitios));

const conDosDecimales = escritor({ minimumFractionDigits: 2, maximumFractionDigits: 2 });
const porCiento = (parte: number): string => `${conDosDecimales(100 * parte)} %`;
/** Lo que da la fórmula con esas medidas, ya escrito. */
export const tasaEscrita = (configuracion: Configuracion): string => porCiento(tasaDe(configuracion));
export const llenoDe = (estado: Estado): number =>
  Math.round((100 * unosDe(estado).size) / medidasDe(estado.configuracion).bits);

const conEste = ({ configuracion, probados }: Estado): readonly number[] =>
  configuracion.seGuardan
    ? [...new Set([...probados, configuracion.sitios])].toSorted((a, b) => a - b)
    : probados;

export const idDePrueba = (sitios: number): IdPieza => `prueba-${String(sitios)}`;
const probables = ({ configuracion }: Estado): readonly number[] =>
  configuracion.seGuardan ? Array.from({ length: SITIOS_QUE_SE_PRUEBAN }, (_, i) => i + 1) : [];

const piezas = (estado: Estado): readonly IdPieza[] => [
  'filtro',
  'lleno',
  'preguntas',
  'quizas',
  'formula',
  ...probables(estado).map(idDePrueba),
];

const enSuSitio = (cuantos: number): string => (cuantos === 1 ? 'un sitio' : `${String(cuantos)} sitios`);

function explicarLoLleno(estado: Estado): string {
  const { configuracion, metidas } = estado;
  if (metidas === 0) return 'Todavía no ha entrado ninguna clave.';
  const lleno = llenoDe(estado);
  const cola =
    lleno < 45
      ? 'Está más vacío de la cuenta. Cabrían más pruebas en cada clave.'
      : lleno > 55
        ? 'Pasa de la mitad, y cada bit que se mira dice menos.'
        : 'Es más o menos la mitad, que es cuando menos falla. Mirar un bit es como tirar una moneda.';
  return `Cada clave pide ${enSuSitio(configuracion.sitios)}. ${cola}`;
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { configuracion, metidas, preguntadas, probados } = estado;
  const { bits, sitios } = medidasDe(configuracion);
  const comun = { id, padre: null, partes: [], relaciones: [] } as const;
  if (id === 'filtro')
    return {
      ...comun,
      nombre: 'El filtro',
      valor: `${String(unosDe(estado).size)} bits de ${String(bits)} a uno`,
      explicacion: `Se ha hecho para ${String(PREVISTAS)} claves, a ${String(configuracion.bitsPorClave)} bits cada una. ${metidas === 0 ? 'Empieza todo a cero.' : `Han entrado ${String(metidas)}, y de ninguna se ha guardado nada más.`}`,
    };
  if (id === 'lleno')
    return {
      ...comun,
      nombre: 'Lo lleno que está',
      valor: `${String(llenoDe(estado))} %`,
      explicacion: explicarLoLleno(estado),
      relaciones: [
        { tipo: 'describe', hacia: 'filtro', explicacion: 'La parte de sus bits que está a uno.' },
      ],
    };
  if (id === 'preguntas')
    return {
      ...comun,
      nombre: 'Las preguntas',
      valor: preguntadas === 0 ? 'sin hacer' : `${String(preguntadas)} hechas`,
      explicacion: 'Son claves que no se han metido, así que la respuesta buena es siempre «no».',
      relaciones: [
        {
          tipo: 'apunta',
          hacia: 'filtro',
          explicacion: `De cada una se miran ${enSuSitio(sitios)}, hasta dar con un cero.`,
        },
      ],
    };
  if (id === 'quizas') {
    const cuantos = falsosDe(estado).length;
    return {
      ...comun,
      nombre: 'Las que reciben un «quizá»',
      valor: preguntadas === 0 ? 'ninguno todavía' : `${String(cuantos)} de ${String(preguntadas)}`,
      explicacion:
        preguntadas === 0
          ? 'Se cuentan cuando se empieza a preguntar.'
          : 'Son los falsos positivos. A cada una le han tocado sitios que ya estaban todos a uno.',
    };
  }
  if (id === 'formula')
    return {
      ...comun,
      nombre: 'Lo que da la fórmula',
      // Antes de preguntar no se dice: adelantaría la respuesta de las escenas.
      valor:
        preguntadas === 0
          ? 'sin calcular'
          : `${tasaEscrita(configuracion)}, una de cada ${String(unaDeCada(configuracion))}`,
      explicacion: `Es la media de un filtro con ${String(configuracion.claves)} claves en ${String(bits)} bits y ${enSuSitio(sitios)}. En uno tan pequeño, lo que se cuenta puede apartarse bastante.`,
    };
  const suyo = probables(estado).find((cuantos) => id === idDePrueba(cuantos));
  if (suyo === undefined) return null;
  return {
    ...comun,
    nombre: `Con ${enSuSitio(suyo)}`,
    valor: probados.includes(suyo)
      ? `falla una de cada ${String(unaDeCada(configuracion, suyo))}`
      : 'sin probar',
    explicacion: probados.includes(suyo)
      ? `Un ${porCiento(tasaDe(configuracion, suyo))} de las que no están.`
      : 'Todavía no se ha llenado el filtro con ese número.',
  };
}

function hacer(estado: Estado): readonly [Estado, Suceso] {
  const { configuracion, metidas, preguntadas } = estado;
  if (metidas < configuracion.claves) {
    const claves = configuracion.claves / TANDAS;
    const despues = { ...estado, metidas: metidas + claves };
    return [
      despues,
      {
        tipo: 'mete',
        claves,
        pedidos: claves * configuracion.sitios,
        nuevos: unosDe(despues).size - unosDe(estado).size,
        piezas: [],
      },
    ];
  }
  const despues: Estado = {
    ...estado,
    preguntadas: preguntadas + DE_GOLPE,
    probados: preguntadas + DE_GOLPE === PREGUNTAS ? conEste(estado) : estado.probados,
  };
  return [
    despues,
    {
      tipo: 'pregunta',
      cuantas: DE_GOLPE,
      quizas: falsosDe(despues).length - falsosDe(estado).length,
      piezas: [],
    },
  ];
}

const contarQuizas = (quizas: number): string =>
  quizas === 0
    ? 'A todas se les dice que no.'
    : quizas === 1
      ? 'Una recibe un «quizá».'
      : `${String(quizas)} reciben un «quizá».`;

function narrar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'mete': {
      const { claves, pedidos, nuevos } = suceso;
      const ya = pedidos - nuevos;
      return `Entran ${String(claves)} claves y piden ${String(pedidos)} bits. ${ya === 0 ? 'Estaban todos a cero.' : ya === 1 ? 'Uno ya estaba a uno.' : `${String(ya)} ya estaban a uno.`}`;
    }
    case 'pregunta':
      return `Se pregunta por ${String(suceso.cuantas)} que no están. ${contarQuizas(suceso.quizas)}`;
    case 'cambia':
      return `Con ${enSuSitio(suceso.sitios)} falla una de cada ${String(suceso.unaDeCada)}.`;
    case 'no-cabe':
      return `Aquí se prueba con entre 1 y ${String(SITIOS_QUE_SE_PRUEBAN)} sitios.`;
    case 'acabado':
      return 'Ya se ha preguntado por las mil.';
  }
}

const seAcabo = ({ preguntadas }: Estado): boolean => preguntadas === PREGUNTAS;

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-falsos-positivos',
  iniciar: (configuracion) => ({ configuracion, metidas: 0, preguntadas: 0, probados: [] }),
  reducir: (antes, accion) => {
    const queCambia = (ahora: Estado): readonly IdPieza[] =>
      piezas(ahora).filter((id) => haCambiado(examinar(antes, id), examinar(ahora, id)));
    if (accion.tipo === 'poner-sitios') {
      const { sitios } = accion;
      const cabe = antes.configuracion.seGuardan && probables(antes).includes(sitios);
      if (!cabe) return { estado: antes, sucesos: [{ tipo: 'no-cabe', sitios }] };
      const configuracion = { ...antes.configuracion, sitios };
      const lleno: Estado = {
        configuracion,
        metidas: configuracion.claves,
        preguntadas: PREGUNTAS,
        probados: antes.probados,
      };
      const estado = { ...lleno, probados: conEste(lleno) };
      return {
        estado,
        sucesos: [{ tipo: 'cambia', sitios, unaDeCada: unaDeCada(configuracion), piezas: queCambia(estado) }],
      };
    }
    if (seAcabo(antes)) return { estado: antes, sucesos: [{ tipo: 'acabado' }] };
    const [estado, suceso] = hacer(antes);
    return { estado, sucesos: [{ ...suceso, piezas: queCambia(estado) }] };
  },
  siguiente: (estado) => (seAcabo(estado) ? null : { tipo: 'seguir' }),
  describir: (accion, estado) => {
    if (accion.tipo === 'poner-sitios') return `Con ${enSuSitio(accion.sitios)}`;
    if (seAcabo(estado)) return 'Ya ha acabado';
    return estado.metidas < estado.configuracion.claves
      ? `Entran ${String(estado.configuracion.claves / TANDAS)} claves más`
      : 'Se pregunta por cien que no están';
  },
  narrar: (suceso) => ({ texto: narrar(suceso), ...('piezas' in suceso && { piezas: suceso.piezas }) }),
  piezas,
  examinar,
  invariantes: [
    {
      nombre: 'a una clave que se ha metido nunca se le dice que no',
      seCumple: (estado) => {
        const medidas = medidasDe(estado.configuracion);
        return Array.from({ length: estado.metidas }, (_, clave) => clave).every((clave) =>
          diceQuiza(clave, medidas, unosDe(estado)),
        );
      },
    },
    {
      nombre: 'cada clave pone a uno como mucho tantos bits como sitios tiene',
      seCumple: (estado) => unosDe(estado).size <= estado.metidas * estado.configuracion.sitios,
    },
  ],
};
