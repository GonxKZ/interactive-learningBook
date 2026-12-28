/**
 * El programa del capítulo, parado un momento. En la repisa están sus tres variables, cada una con su hueco, su bandera
 * y la ficha del turno. Delante, los hilos, con sus líneas y una bola en la que van a hacer. Del que está parado sale un
 * cordel hasta la bandera a la que espera. Cuando una línea se ha hecho, en su sitio se lee lo que ha dado.
 *
 * En el papel ya han arrancado todos, y `base` todavía no ha dado su valor.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, dePie, flecha, pasosDe } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** De `base` se cuenta cada parte. Las otras dos son una pieza cada una. */
const VARIABLES = {
  base: { x: -11.4, piezas: { marco: 'variable', hueco: 'hueco', bandera: 'aviso', turno: 'turno' } },
  impuesto: {
    x: 0,
    piezas: {
      marco: 'variable-impuesto',
      hueco: 'variable-impuesto',
      bandera: 'variable-impuesto',
      turno: 'variable-impuesto',
    },
  },
  total: {
    x: 11.4,
    piezas: {
      marco: 'variable-total',
      hueco: 'variable-total',
      bandera: 'variable-total',
      turno: 'variable-total',
    },
  },
} as const;
type IdVariable = keyof typeof VARIABLES;

interface Hilo {
  readonly x: number;
  readonly ancho: number;
  readonly pieza: string;
  readonly codigo: readonly string[];
}
const HILOS = {
  base: { x: -12.9, ancho: 7.6, pieza: 'hilo-base', codigo: ['base.da(200)'] },
  impuesto: {
    x: -3.9,
    ancho: 8.9,
    pieza: 'hilo-impuesto',
    codigo: ['b = base.lee()', 'impuesto.da(b*21//100)'],
  },
  suma: {
    x: 5.2,
    ancho: 7.6,
    pieza: 'hilo-suma',
    codigo: ['b = base.lee()', 'i = impuesto.lee()', 'total.da(b + i)'],
  },
  principal: { x: 13.7, ancho: 7.6, pieza: 'principal', codigo: ['print(total.lee())'] },
} as const satisfies Readonly<Record<string, Hilo>>;
type IdHilo = keyof typeof HILOS;

const esVariable = (id: string): id is IdVariable => id in VARIABLES;
const esHilo = (id: string): id is IdHilo => id in HILOS;
const LAS_VARIABLES: readonly IdVariable[] = Object.keys(VARIABLES).filter(esVariable);
const LOS_HILOS: readonly IdHilo[] = Object.keys(HILOS).filter(esHilo);

/** Un hilo que ha arrancado. */
interface Arrancado {
  /** Lo que han dado las líneas que ya ha hecho. La siguiente es en la que está. */
  readonly hechas?: readonly string[];
  readonly espera?: IdVariable;
  /** Se ha acabado en esa línea sin poder hacerla. */
  readonly fallo?: boolean;
  /** Lo que se lee detrás de su nombre, si no se saca de lo demás. */
  readonly dice?: string;
  /** Las líneas que lleva en el caso en que se le cambia el programa. */
  readonly codigo?: readonly string[];
}
interface Variable {
  readonly valor?: string;
  readonly bandera?: 'abajo' | 'arriba' | 'quitada';
  /** El hilo que tiene la ficha, si no está en su sitio. */
  readonly turno?: IdHilo | 'quitado';
}
type Hilos = Readonly<Partial<Record<IdHilo, Arrancado>>>;
type Variables = Readonly<Partial<Record<IdVariable, Variable>>>;
export interface Estado {
  /** El que no está no ha arrancado. */
  readonly hilos: Hilos;
  /** La que no está sigue vacía y con la bandera abajo. */
  readonly variables: Variables;
}

const NADIE: Estado = { hilos: {}, variables: {} };
export const REPOSO: Estado = {
  hilos: {
    base: {},
    impuesto: { espera: 'base' },
    suma: { espera: 'base' },
    principal: { espera: 'total' },
  },
  variables: {},
};

interface Cambio {
  readonly hilos?: Hilos;
  readonly variables?: Variables;
}
/** Lo que hay después de cada paso, si en cada uno solo cambia lo que se dice. */
function seguir(desde: Estado, ...cambios: readonly Cambio[]): readonly Estado[] {
  let va = desde;
  return cambios.map(({ hilos, variables }) => {
    va = { hilos: { ...va.hilos, ...hilos }, variables: { ...va.variables, ...variables } };
    return va;
  });
}

const ARRIBA = 'arriba';
const da = (valor: string): Variable => ({ valor, bandera: ARRIBA });
const SIN_BANDERA: Variable = { bandera: 'quitada', turno: 'quitado' };
const SIN_BANDERAS: Variables = { base: SIN_BANDERA, impuesto: SIN_BANDERA, total: SIN_BANDERA };
const CON_CERO: Variable = { ...SIN_BANDERA, valor: '0' };

const BASE_HECHA: Arrancado = { hechas: ['base.da(200)'] };
const IMPUESTO_HECHO: Arrancado = { hechas: ['b = 200', 'impuesto.da(42)'] };
const SUMA_HECHA: Arrancado = { hechas: ['b = 200', 'i = 42', 'total.da(242)'] };
const IMPRIME: Arrancado = { hechas: ['imprime 242'] };
const OTRO_VALOR = ['base.da(300)'] as const;
const LO_PASA_IMPUESTO = ['b = error', 'impuesto.da(error)'] as const;
const LO_PASA_SUMA = ['b = error', 'total.da(error)'] as const;

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'suma-la-primera': seguir(
    NADIE,
    { hilos: { suma: { espera: 'base' } } },
    { hilos: { impuesto: { espera: 'base' } } },
    { hilos: { base: {}, principal: { espera: 'total' } } },
    { variables: { base: { valor: '200' } } },
    {
      hilos: { base: BASE_HECHA, impuesto: { hechas: ['b = 200'] }, suma: { hechas: ['b = 200'] } },
      variables: { base: da('200') },
    },
    { hilos: { suma: { hechas: ['b = 200'], espera: 'impuesto' } } },
    {
      hilos: { impuesto: IMPUESTO_HECHO, suma: { hechas: ['b = 200', 'i = 42'] } },
      variables: { impuesto: da('42') },
    },
    { hilos: { suma: SUMA_HECHA, principal: {} }, variables: { total: da('242') } },
    { hilos: { principal: IMPRIME } },
  ),
  'suma-la-ultima': seguir(
    NADIE,
    { hilos: { base: BASE_HECHA }, variables: { base: da('200') } },
    { hilos: { impuesto: IMPUESTO_HECHO }, variables: { impuesto: da('42') } },
    { hilos: { suma: SUMA_HECHA }, variables: { total: da('242') } },
    { hilos: { principal: IMPRIME } },
  ),
  'con-un-cero': seguir(
    NADIE,
    { variables: { base: CON_CERO, impuesto: CON_CERO, total: CON_CERO } },
    { hilos: { suma: { hechas: ['b = 0', 'i = 0', 'total.da(0)'] } } },
    { hilos: { impuesto: { hechas: ['b = 0', 'impuesto.da(0)'] } } },
    { hilos: { principal: { hechas: ['imprime 0'] } } },
    { hilos: { base: BASE_HECHA }, variables: { base: { ...CON_CERO, valor: '200' } } },
  ),
  'mirar-sin-parar': seguir(
    NADIE,
    { variables: SIN_BANDERAS },
    {
      hilos: { suma: { codigo: ['¿hay algo? no', '¿y ahora? no', '¿y ahora? no'], dice: 'mira sin parar' } },
    },
    {
      hilos: { base: BASE_HECHA, suma: { hechas: ['b = 200'] } },
      variables: { base: { ...SIN_BANDERA, valor: '200' } },
    },
  ),
  'la-bandera-antes': seguir(
    REPOSO,
    { hilos: { impuesto: {}, suma: {} }, variables: { base: { bandera: ARRIBA } } },
    { hilos: { impuesto: { codigo: ['b = ¿?', 'impuesto.da(b*21//100)'], fallo: true } } },
    {
      hilos: { base: BASE_HECHA, suma: { hechas: ['b = 200'], espera: 'impuesto' } },
      variables: { base: da('200') },
    },
  ),
  'dos-valores': seguir(
    NADIE,
    {
      hilos: { base: {}, principal: { codigo: OTRO_VALOR, dice: 'espera el turno' } },
      variables: { base: { turno: 'base' } },
    },
    { hilos: { base: BASE_HECHA }, variables: { base: da('200') } },
    {
      hilos: { principal: { codigo: ['ya valía 200'], fallo: true } },
      variables: { base: { ...da('200'), turno: 'principal' } },
    },
  ),
  'sin-el-turno': seguir(
    NADIE,
    {
      hilos: {
        base: { dice: 'la ve abajo' },
        impuesto: { espera: 'base' },
        principal: { codigo: OTRO_VALOR, dice: 'la ve abajo' },
      },
      variables: { base: { turno: 'quitado' } },
    },
    {
      hilos: { base: BASE_HECHA, impuesto: IMPUESTO_HECHO },
      variables: { base: { ...da('200'), turno: 'quitado' }, impuesto: da('42') },
    },
    {
      hilos: { principal: { codigo: OTRO_VALOR, hechas: OTRO_VALOR } },
      variables: { base: { ...da('300'), turno: 'quitado' } },
    },
    {
      hilos: { suma: { hechas: ['b = 300', 'i = 42', 'total.da(342)'] } },
      variables: { total: da('342') },
    },
  ),
  'base-falla': seguir(
    REPOSO,
    { hilos: { base: { codigo: ['base.da(precio())'], fallo: true } } },
    { hilos: { impuesto: {}, suma: {} }, variables: { base: da('error') } },
    {
      hilos: {
        impuesto: { codigo: LO_PASA_IMPUESTO, hechas: LO_PASA_IMPUESTO },
        suma: { codigo: LO_PASA_SUMA, hechas: LO_PASA_SUMA },
        principal: {},
      },
      variables: { impuesto: da('error'), total: da('error') },
    },
    { hilos: { principal: { hechas: ['sale el error'] } } },
  ),
  'se-esperan': seguir(
    NADIE,
    { hilos: { base: { codigo: ['i = impuesto.lee()', 'base.da(i*100//21)'], espera: 'impuesto' } } },
    { hilos: { impuesto: { espera: 'base' } } },
    { hilos: { suma: { espera: 'base' }, principal: { espera: 'total' } } },
  ),
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

/* ---- Dónde va cada cosa ---- */

/** La cara de arriba de la repisa. */
const REPISA = 7;
const MARCO: V3 = [9.8, 5.3, 1];
const RENGLON = 1.15;
/** El canto de arriba de los hilos. Las líneas cuelgan de ahí, tengan las que tengan. */
const CIMA = 4.9;
const DELANTE = 1.4;
const NADA: V3 = [0.002, 0.002, 0.002];

/** Lo que ocupa de ancho una letra de cuerpo 1. En la de código todas miden lo mismo, y en la otra es la media. */
const POR_LETRA = { codigo: 0.43, interfaz: 0.42 } as const;
const queQuepa = (texto: string, cuerpo: number, ancho: number, letra: keyof typeof POR_LETRA): number =>
  Math.min(cuerpo, (ancho - 0.7) / (texto.length * POR_LETRA[letra]));

/** Donde está la bandera, que es adonde llegan los cordeles. */
const alPieDeLaBandera = (id: IdVariable): V3 => [VARIABLES[id].x + 2.8, REPISA + 0.35, 0.45];

function dibujarVariable(id: IdVariable, estado: Estado): readonly Solido[] {
  const { x, piezas } = VARIABLES[id];
  const { valor, bandera = 'abajo', turno }: Variable = estado.variables[id] ?? {};
  const izquierda = x - 1.1;
  const [enX, , enZ] = alPieDeLaBandera(id);
  const quienLoDa = id === 'total' ? 'suma' : id;
  const conFicha = turno === undefined || turno === 'quitado' ? null : HILOS[turno];
  return [
    dePie(`${id}/marco`, piezas.marco, [x, REPISA, -1], MARCO, 'carton', { tono: 0.15 }),
    dePie(`${id}/nombre`, piezas.marco, [izquierda, REPISA + 3.85, 0], [5.8, 1.15, 0.15], 'papel', {
      renglones: [id],
      cuerpo: 1,
      aparte: [0, 0.4, 0.8],
      turno: 0.2,
    }),
    dePie(`${id}/hueco`, piezas.hueco, [izquierda, REPISA + 0.55, 0], [5.8, 2.95, 0.12], 'resina', {
      renglones: valor === undefined ? ['vacío'] : [],
      cuerpo: 0.9,
      letra: 'interfaz',
      tinta: 'claro',
      aparte: [0, 0, 0.8],
      turno: 0.2,
    }),
    // Mientras nadie la da, la cifra está en la línea del hilo que la dará, tan pequeña que no se ve.
    dePie(
      `${id}/valor`,
      piezas.hueco,
      valor === undefined ? [HILOS[quienLoDa].x, CIMA - 2 * RENGLON, 2] : [izquierda, REPISA + 0.85, 0.14],
      valor === undefined ? NADA : [4.9, 2.35, 0.16],
      'papel',
      {
        renglones: valor === undefined ? [] : [valor],
        cuerpo: 1.6,
        luz: 0.7,
        aparte: [0, 0, 1.6],
        turno: 0.4,
      },
    ),
    caja(
      `${id}/asta`,
      piezas.bandera,
      [enX + 1.5, REPISA + 0.2, 0.25],
      bandera === 'quitada' ? NADA : [0.2, 6.7, 0.2],
      'aluminio',
      { aparte: [0.5, 0, 0.9], turno: 0.6 },
    ),
    dePie(
      `${id}/bandera`,
      piezas.bandera,
      [enX + 0.45, bandera === ARRIBA ? REPISA + 5.6 : REPISA + 0.35, enZ - 0.1],
      bandera === 'quitada' ? NADA : [1.9, 1.2, 0.1],
      'laca',
      { luz: bandera === ARRIBA ? 1 : 0, aparte: [0.5, 0, 0.9], turno: 0.6 },
    ),
    dePie(
      `${id}/turno`,
      piezas.turno,
      conFicha === null
        ? [enX + 0.1, REPISA + 2.4, 0]
        : [conFicha.x + conFicha.ancho / 2 - 1.1, CIMA + 0.05, DELANTE + 0.1],
      turno === 'quitado' ? NADA : [2, 1, 0.14],
      'oro',
      {
        renglones: turno === 'quitado' ? [] : ['turno'],
        cuerpo: 0.72,
        letra: 'interfaz',
        luz: conFicha === null ? 0 : 1,
        aparte: [0.9, 0.3, 0.6],
        turno: 0.8,
      },
    ),
  ];
}

const comoEsta = (id: IdHilo, suyo: Arrancado | undefined, lineas: number): string => {
  if (suyo === undefined) return id;
  if (suyo.fallo === true) return `${id} ha fallado`;
  if (suyo.dice !== undefined) return `${id} ${suyo.dice}`;
  if (suyo.espera !== undefined) return `${id} espera a ${suyo.espera}`;
  return (suyo.hechas?.length ?? 0) === lineas ? `${id} ha acabado` : id;
};

function dibujarHilo(id: IdHilo, estado: Estado): readonly Solido[] {
  const { x, ancho, pieza, codigo: elDeSiempre }: Hilo = HILOS[id];
  const suyo = estado.hilos[id];
  const codigo = suyo?.codigo ?? elDeSiempre;
  const hechas = suyo?.hechas ?? [];
  const cabecera = comoEsta(id, suyo, codigo.length);
  const fallo = suyo?.fallo === true;
  const corre = suyo !== undefined && suyo.espera === undefined && !fallo;
  /** En la que está. Sin arrancar espera junto al nombre, y al acabar ya no está. */
  const va = suyo === undefined ? -1 : hechas.length;
  const acabado = va >= codigo.length || fallo;
  // Hay sitio para tres: las que no se usan están detrás de la primera, tan pequeñas que no se ven.
  const lineas = [0, 1, 2].map((i): Solido => {
    const texto = hechas[i] ?? codigo[i];
    const y = CIMA - (i + 2) * RENGLON;
    return texto === undefined
      ? dePie(`hilo-${id}/linea-${String(i)}`, pieza, [x, CIMA - 2 * RENGLON, DELANTE - 0.1], NADA, 'papel')
      : dePie(
          `hilo-${id}/linea-${String(i)}`,
          pieza,
          [x, y, DELANTE],
          [ancho, RENGLON - 0.05, 0.3],
          'papel',
          {
            renglones: [texto],
            cuerpo: queQuepa(texto, 0.86, ancho, 'codigo'),
            tono: i < hechas.length ? 0.2 : -0.1,
            luz: i < hechas.length ? 0.35 : i === va && corre ? 0.9 : 0,
          },
        );
  });
  return [
    dePie(`hilo-${id}/nombre`, pieza, [x, CIMA - RENGLON, DELANTE], [ancho, RENGLON - 0.05, 0.4], 'oxido', {
      tono: suyo === undefined ? -0.4 : -0.7,
      renglones: [cabecera],
      cuerpo: queQuepa(cabecera, 0.94, ancho, 'interfaz'),
      letra: 'interfaz',
      tinta: 'claro',
    }),
    ...lineas,
    caja(
      `hilo-${id}/va`,
      pieza,
      [x - ancho / 2 - 0.38, CIMA - (Math.min(va, 2) + 2) * RENGLON + 0.25, DELANTE + 0.15],
      acabado ? NADA : [0.55, 0.55, 0.55],
      'cobre',
      { luz: corre && !acabado ? 1 : 0, canto: 0.26 },
    ),
  ];
}

/** Del que está parado, hasta la bandera a la que espera. El que no espera lo tiene recogido. */
const losCordeles = (estado: Estado): readonly Solido[] =>
  LOS_HILOS.flatMap((id, i) => {
    const { x, ancho } = HILOS[id];
    const espera = estado.hilos[id]?.espera;
    const de: V3 = [x + (id === 'principal' ? 0.6 : -ancho / 4), CIMA, DELANTE + 0.2];
    const [aX, aY, aZ] = alPieDeLaBandera(espera ?? 'base');
    return flecha(`espera/${id}`, 'espera', de, [aX - 0.7 + i * 0.45, aY + 0.1, aZ + 0.1], {
      radio: 0.11,
      arco: 0,
      tendida: espera !== undefined,
    });
  });

/** Cuelga del papel, como los hilos. */
const LA_REPISA = caja('repisa', null, [0, REPISA - 0.45, -0.5], [35, 0.43, 2.6], 'carton', { tono: -0.25 });

const todo = (estado: Estado): readonly Solido[] => [
  LA_REPISA,
  ...LAS_VARIABLES.flatMap((id) => dibujarVariable(id, estado)),
  ...LOS_HILOS.flatMap((id) => dibujarHilo(id, estado)),
  ...losCordeles(estado),
];

const { pose: POSE } = conCamara(todo(REPOSO), { grados: -7, altura: 13 });

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todo(estado) });
