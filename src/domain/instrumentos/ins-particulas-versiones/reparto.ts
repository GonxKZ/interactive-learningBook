/** Contar, acumular y dar sitio: el reparto de `ejemplos/particulas/cpu/en-paralelo.hpp`, a la vista. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { crearEstadoInicial, ordenarPorCeldas } from '#dominio/particulas/modelo.ts';
import { tramoDelHilo } from '#dominio/particulas/versiones.ts';

export interface ConfiguracionDeReparto {
  readonly que: 'repartir';
  readonly cuantas: number;
  readonly semilla: number;
  readonly hilos: 1 | 2;
}

export interface EstadoDeReparto extends ConfiguracionDeReparto {
  /** La celda de cada partícula, en el orden en que llegan. */
  readonly celdas: readonly number[];
  readonly fase: 'contar' | 'acumular' | 'poner' | 'hecho';
  /** Cuántas partículas lleva cada hilo en esta fase, o cuántas celdas se han acumulado. */
  readonly hecho: number;
  /** De cada hilo y cada celda: primero, cuántas hay, y al acumular, el sitio de la siguiente. */
  readonly cuentas: readonly (readonly number[])[];
  /** Los sitios que ya se han dado al acumular. */
  readonly dados: number;
  /** Qué partícula hay en cada sitio. */
  readonly sitios: readonly (number | null)[];
}

/** Lo que hace un hilo en un paso. */
export interface Movimiento {
  readonly hilo: number;
  readonly particula: number;
  readonly celda: number;
  /** La cuenta que queda, o el sitio al que va. */
  readonly numero: number;
}

export type SucesoDeReparto =
  | { readonly tipo: 'cuenta'; readonly movimientos: readonly Movimiento[] }
  | { readonly tipo: 'acumula'; readonly celda: number; readonly empiezan: readonly number[] }
  | { readonly tipo: 'pone'; readonly movimientos: readonly Movimiento[] };

export function iniciarReparto(configuracion: ConfiguracionDeReparto): EstadoDeReparto {
  const { particulas, celdasPorLado } = crearEstadoInicial(configuracion.cuantas, configuracion.semilla);
  const { celdaDeParticula, histograma } = ordenarPorCeldas(particulas, celdasPorLado);
  return {
    ...configuracion,
    celdas: celdaDeParticula,
    fase: 'contar',
    hecho: 0,
    cuentas: Array.from({ length: configuracion.hilos }, () => histograma.map(() => 0)),
    dados: 0,
    sitios: particulas.map(() => null),
  };
}

export const cuantasCeldas = ({ cuentas }: EstadoDeReparto): number => cuentas[0]?.length ?? 0;

/** El hilo que lleva una partícula. */
export function hiloDe({ cuantas, hilos }: EstadoDeReparto, particula: number): number {
  const [, hasta] = tramoDelHilo(cuantas, 0, hilos);
  return particula < hasta ? 0 : 1;
}

/** La partícula que le toca ahora a cada hilo, si le queda alguna. */
export function tocan(
  estado: EstadoDeReparto,
): readonly { readonly hilo: number; readonly particula: number }[] {
  if (estado.fase !== 'contar' && estado.fase !== 'poner') return [];
  return estado.cuentas.flatMap((_, hilo) => {
    const [desde, hasta] = tramoDelHilo(estado.cuantas, hilo, estado.hilos);
    return desde + estado.hecho < hasta ? [{ hilo, particula: desde + estado.hecho }] : [];
  });
}

const conUnaMas = (
  cuentas: EstadoDeReparto['cuentas'],
  hilo: number,
  celda: number,
): EstadoDeReparto['cuentas'] =>
  cuentas.map((suyas, h) => (h === hilo ? suyas.map((n, c) => (c === celda ? n + 1 : n)) : suyas));

const deLaMasLarga = ({ cuantas, hilos }: EstadoDeReparto): number => Math.ceil(cuantas / hilos);

export function repartir(estado: EstadoDeReparto): {
  readonly estado: EstadoDeReparto;
  readonly suceso: SucesoDeReparto | null;
} {
  if (estado.fase === 'hecho') return { estado, suceso: null };
  const hecho = estado.hecho + 1;
  if (estado.fase === 'acumular') {
    const celda = estado.hecho;
    let { dados } = estado;
    const empiezan = estado.cuentas.map((suyas) => {
      const empieza = dados;
      dados += suyas[celda] ?? 0;
      return empieza;
    });
    const acaba = hecho === cuantasCeldas(estado);
    return {
      estado: {
        ...estado,
        dados,
        cuentas: estado.cuentas.map((suyas, h) =>
          suyas.map((n, c) => (c === celda ? (empiezan[h] ?? 0) : n)),
        ),
        fase: acaba ? 'poner' : 'acumular',
        hecho: acaba ? 0 : hecho,
      },
      suceso: { tipo: 'acumula', celda, empiezan },
    };
  }
  const acaba = hecho === deLaMasLarga(estado);
  const movimientos: Movimiento[] = [];
  let { cuentas } = estado;
  const sitios = [...estado.sitios];
  for (const { hilo, particula } of tocan(estado)) {
    const celda = estado.celdas[particula] ?? 0;
    const cuenta = cuentas[hilo]?.[celda] ?? 0;
    cuentas = conUnaMas(cuentas, hilo, celda);
    if (estado.fase === 'poner') sitios[cuenta] = particula;
    movimientos.push({ hilo, particula, celda, numero: estado.fase === 'poner' ? cuenta : cuenta + 1 });
  }
  const contando = estado.fase === 'contar';
  return {
    estado: {
      ...estado,
      cuentas,
      sitios,
      fase: acaba ? (contando ? 'acumular' : 'hecho') : estado.fase,
      hecho: acaba ? 0 : hecho,
    },
    suceso: { tipo: contando ? 'cuenta' : 'pone', movimientos },
  };
}

/** La celda a la que pertenece un sitio. `null` mientras no se haya acumulado. */
export function celdaDelSitio({ celdas, fase }: EstadoDeReparto, sitio: number): number | null {
  if (fase === 'contar' || fase === 'acumular') return null;
  return celdas.toSorted((una, otra) => una - otra)[sitio] ?? null;
}

const FASES: Readonly<
  Record<EstadoDeReparto['fase'], { readonly valor: string; readonly explicacion: string }>
> = {
  contar: {
    valor: 'contar',
    explicacion: 'Se pasa por las partículas y se cuenta cuántas hay en cada celda.',
  },
  acumular: {
    valor: 'acumular',
    explicacion: 'Se suman las cuentas en orden, y cada celda sabe en qué sitio empieza.',
  },
  poner: {
    valor: 'dar sitio',
    explicacion: 'Se vuelve a pasar por las partículas, y cada una va a su sitio.',
  },
  hecho: { valor: 'hecho', explicacion: 'Las de cada celda están juntas, y en el orden en que llegaron.' },
};

export const raicesDeReparto = ({ cuentas }: EstadoDeReparto): readonly IdPieza[] => [
  'fase',
  'llegada',
  ...cuentas.map((_, hilo): IdPieza => `cuentas-${hilo}`),
  'repartidas',
];

function particula(estado: EstadoDeReparto, id: IdPieza, numero: number): PiezaViva | null {
  const celda = estado.celdas[numero];
  if (celda === undefined) return null;
  const hilo = hiloDe(estado, numero);
  const sitio = estado.sitios.indexOf(numero);
  const relaciones: RelacionViva[] = [
    {
      tipo: 'controla',
      hacia: `cuentas-${hilo}/celda-${celda}`,
      explicacion: `Está en la celda ${celda}, y cambia su cuenta.`,
    },
  ];
  if (sitio >= 0)
    relaciones.push({
      tipo: 'copia',
      hacia: `repartidas/sitio-${sitio}`,
      explicacion: 'Aquí ha ido a parar.',
    });
  return {
    id,
    padre: 'llegada',
    nombre: `Partícula ${numero}`,
    valor: `celda ${celda}`,
    explicacion: `${estado.hilos === 2 ? `La lleva el hilo ${hilo}. ` : ''}${sitio < 0 ? 'Todavía no tiene sitio.' : `Ha ido al sitio ${sitio}.`}`,
    partes: [],
    relaciones,
  };
}

function cuenta(estado: EstadoDeReparto, id: IdPieza, hilo: number, celda: number): PiezaViva | null {
  const valor = estado.cuentas[hilo]?.[celda];
  if (valor === undefined) return null;
  const acumulada =
    estado.fase === 'poner' ||
    estado.fase === 'hecho' ||
    (estado.fase === 'acumular' && celda < estado.hecho);
  const suyas = estado.celdas.flatMap((una, numero) =>
    una === celda && hiloDe(estado, numero) === hilo ? [numero] : [],
  );
  const libre = acumulada && suyas.some((numero) => !estado.sitios.includes(numero));
  return {
    id,
    padre: `cuentas-${hilo}`,
    nombre: estado.hilos === 2 ? `Celda ${celda}, hilo ${hilo}` : `Celda ${celda}`,
    valor: String(valor),
    explicacion: explicarCuenta(estado, { hilo, valor, suyas: suyas.length, acumulada, libre }),
    partes: [],
    relaciones: libre
      ? [{ tipo: 'apunta', hacia: `repartidas/sitio-${valor}`, explicacion: 'Es el primer sitio libre.' }]
      : [],
  };
}

/** Lo que es una cuenta depende del momento: primero cuenta, después dice dónde va la siguiente y al final sobra. */
function explicarCuenta(
  { hilos }: EstadoDeReparto,
  {
    hilo,
    valor,
    suyas,
    acumulada,
    libre,
  }: {
    readonly hilo: number;
    readonly valor: number;
    readonly suyas: number;
    readonly acumulada: boolean;
    readonly libre: boolean;
  },
): string {
  if (!acumulada) return 'Cuántas partículas de esta celda se han contado.';
  if (suyas === 0)
    return hilos === 2
      ? `El hilo ${hilo} no lleva ninguna partícula de esta celda.`
      : 'En esta celda no hay ninguna partícula.';
  if (!libre) return `Ya están todas en su sitio. La última ha ido al ${valor - 1}.`;
  return `La siguiente partícula de esta celda${hilos === 2 ? ` que lleve el hilo ${hilo}` : ''} va al sitio ${valor}.`;
}

export function examinarReparto(estado: EstadoDeReparto, id: IdPieza): PiezaViva | null {
  const base = { id, padre: null, partes: [], relaciones: [] };
  if (id === 'fase') return { ...base, nombre: 'Lo que se hace', ...FASES[estado.fase] };
  if (id === 'llegada')
    return {
      ...base,
      nombre: 'Las partículas, como llegan',
      valor: `${estado.cuantas}`,
      explicacion: 'Cada una lleva su celda, que sale de quitarle los decimales a su posición.',
      partes: estado.celdas.map((_, numero): IdPieza => `llegada/p-${numero}`),
    };
  if (id === 'repartidas')
    return {
      ...base,
      nombre: 'Las partículas, repartidas',
      valor: `${estado.sitios.filter((una) => una !== null).length} de ${estado.cuantas}`,
      explicacion: 'Es otro array. Las de una celda van juntas.',
      partes: estado.sitios.map((_, sitio): IdPieza => `repartidas/sitio-${sitio}`),
    };
  const [raiz = '', parte] = id.split('/');
  const numero = Number(/\d+$/u.exec(parte ?? raiz)?.[0] ?? NaN);
  if (raiz === 'llegada') return id === `llegada/p-${numero}` ? particula(estado, id, numero) : null;
  if (raiz === 'repartidas') {
    const una = estado.sitios[numero];
    if (una === undefined || id !== `repartidas/sitio-${numero}`) return null;
    const celda = celdaDelSitio(estado, numero);
    return {
      ...base,
      padre: 'repartidas',
      nombre: `Sitio ${numero}`,
      valor: una === null ? 'vacío' : `partícula ${una}`,
      explicacion: celda === null ? 'Todavía no se sabe de qué celda será.' : `Es de la celda ${celda}.`,
    };
  }
  const hilo = estado.cuentas.findIndex((_, h) => raiz === `cuentas-${h}`);
  const suyas = estado.cuentas[hilo];
  if (suyas === undefined) return null;
  if (parte !== undefined) return id === `${raiz}/celda-${numero}` ? cuenta(estado, id, hilo, numero) : null;
  return {
    ...base,
    nombre: estado.hilos === 2 ? `Las cuentas del hilo ${hilo}` : 'Las cuentas',
    valor: suyas.join(', '),
    explicacion:
      estado.fase === 'contar'
        ? 'Un número por celda, con las partículas que se llevan contadas.'
        : 'Al acumular, cada cuenta se cambia por el sitio de la siguiente partícula de esa celda.',
    partes: suyas.map((_, celda): IdPieza => `${raiz}/celda-${celda}`),
  };
}

const juntar = (frases: readonly string[]): string => frases.join(', y ');

export function narrarReparto(suceso: SucesoDeReparto): string {
  switch (suceso.tipo) {
    case 'cuenta': {
      const [una] = suceso.movimientos;
      if (suceso.movimientos.length === 1 && una !== undefined)
        return `La partícula ${una.particula} está en la celda ${una.celda}, y su cuenta sube a ${una.numero}.`;
      return `${juntar(suceso.movimientos.map(({ hilo, particula: p, celda }) => `${hilo === 0 ? 'El' : 'el'} hilo ${hilo} cuenta la ${p} en la celda ${celda}`))}.`;
    }
    case 'acumula': {
      const [primera = 0, segunda] = suceso.empiezan;
      return segunda === undefined
        ? `La celda ${suceso.celda} empieza en el sitio ${primera}${suceso.celda === 0 ? '' : ', detrás de todas las anteriores'}.`
        : `En la celda ${suceso.celda}, las del hilo 0 empiezan en el sitio ${primera} y las del hilo 1, en el ${segunda}.`;
    }
    case 'pone': {
      const [una] = suceso.movimientos;
      if (suceso.movimientos.length === 1 && una !== undefined)
        return `La partícula ${una.particula} va al sitio ${una.numero}, el primero que quedaba libre en la celda ${una.celda}.`;
      return `${juntar(suceso.movimientos.map(({ hilo, particula: p, numero }) => `${hilo === 0 ? 'El' : 'el'} hilo ${hilo} pone la ${p} en el sitio ${numero}`))}.`;
    }
  }
}

export function describirReparto(estado: EstadoDeReparto): string {
  if (estado.fase === 'hecho') return 'Ya están todas repartidas';
  if (estado.fase === 'acumular') return `Acumula la celda ${estado.hecho}`;
  const cuales = tocan(estado)
    .map(({ particula: p }) => String(p))
    .join(' y ');
  return `${estado.fase === 'contar' ? 'Cuenta' : 'Da sitio a'} ${cuales.includes('y') ? 'las' : 'la'} ${cuales}`;
}
