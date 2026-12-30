/** Una función a la que se llama muchas veces: primero la hace un intérprete y después código con una suposición. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { apuntar, cabe } from './apunte.ts';
import type { Apunte, Clase, Supuesto } from './apunte.ts';

/** Lo que cuesta cada cosa, en pasos. */
export const PRECIOS = { interpretar: 10, conGuardas: 2, general: 5, compilar: 60, volver: 20 } as const;

export interface Configuracion {
  /** Las llamadas que hace el programa, en orden. */
  readonly cola: readonly Clase[];
  /** Cuántas llamadas seguidas hace el intérprete antes de compilar. */
  readonly umbral: number;
}

/** Una llamada que ya se ha hecho. */
export interface Hecha {
  readonly clase: Clase;
  /** Quién la hizo. La que `vuelve` entró en el código compilado, no cabía y la terminó el intérprete. */
  readonly como: 'interpreta' | 'con-guardas' | 'general' | 'vuelve';
  /** Lo que suponía el código compilado al llegar ella, si lo había. */
  readonly suponia: Supuesto | null;
  /** Si con ella se llegó al número de llamadas y se compiló. */
  readonly compila: boolean;
  /** Los pasos que se llevaban gastados al acabarla. */
  readonly gastado: number;
}

export interface Estado extends Configuracion {
  /** Las llamadas ya hechas, también las que ha añadido el lector. */
  readonly hechas: number;
  /** Una por llamada, en orden. */
  readonly historia: readonly Hecha[];
  /** Cuántas quedan por hacer de la cola. */
  readonly lugar: number;
  readonly contador: number;
  readonly apunte: Apunte;
  /** Lo que supone el código compilado, si lo hay. */
  readonly codigo: Supuesto | null;
  readonly interpretadas: number;
  readonly conGuardas: number;
  readonly generales: number;
  readonly compilaciones: number;
  readonly vueltas: number;
}

export type Accion = { readonly tipo: 'sigue' } | { readonly tipo: 'llama'; readonly clase: Clase };

export type Suceso = (
  | { readonly tipo: 'interpreta'; readonly llamada: string; readonly quedan: number }
  | { readonly tipo: 'compila'; readonly supone: Supuesto; readonly umbral: number }
  | { readonly tipo: 'corre'; readonly llamada: string; readonly supone: Supuesto }
  | { readonly tipo: 'vuelve'; readonly llamada: string; readonly supone: Supuesto; readonly ahora: Supuesto }
  | { readonly tipo: 'no-queda' }
) & { readonly piezas: readonly IdPieza[] };

/** La llamada, como se escribiría en el programa. */
export function escribir(clase: Clase, numero: number): string {
  switch (clase) {
    case 'entero':
      return `\`suma(${numero}, 1)\``;
    case 'decimal':
      return `\`suma(${numero}.5, 1)\``;
    case 'texto':
      return "`suma('a', 'b')`";
  }
}

export const gastado = ({ interpretadas, conGuardas, generales, compilaciones, vueltas }: Estado): number =>
  interpretadas * PRECIOS.interpretar +
  conGuardas * PRECIOS.conGuardas +
  generales * PRECIOS.general +
  compilaciones * PRECIOS.compilar +
  vueltas * PRECIOS.volver;

/** Lo que se habría gastado si solo hubiera intérprete. */
export const sinCompilar = ({ hechas }: Estado): number => hechas * PRECIOS.interpretar;

const SUPONE: Readonly<Record<Supuesto, string>> = {
  enteros: 'que los dos son enteros pequeños',
  números: 'que los dos son números',
  textos: 'que los dos son textos',
  cualquiera: 'nada, y vale para cualquier cosa',
};

const HA_VISTO: Readonly<Record<Apunte, string>> = {
  nada: 'nada todavía',
  enteros: 'solo enteros',
  números: 'enteros y decimales',
  textos: 'solo textos',
  cualquiera: 'números y textos',
};

const veces = (cuantas: number): string => (cuantas === 1 ? 'una vez' : `${cuantas} veces`);

const RAICES = ['llamadas', 'interprete', 'codigo', 'gasto'] as const;

function piezaDeGasto(estado: Estado, id: IdPieza): PiezaViva | null {
  const base = { id, partes: [], relaciones: [] };
  if (id === 'gasto')
    return {
      ...base,
      padre: null,
      nombre: 'Lo que se ha gastado',
      valor: `${gastado(estado)} pasos`,
      explicacion: `Interpretar una llamada cuesta ${PRECIOS.interpretar}. Con guardas cuesta ${PRECIOS.conGuardas}, y con el código general, ${PRECIOS.general}. Compilar son ${PRECIOS.compilar}, y volver al intérprete, ${PRECIOS.volver}.`,
      partes: ['gasto/sin-compilar'],
    };
  return id === 'gasto/sin-compilar'
    ? {
        ...base,
        padre: 'gasto',
        nombre: 'Lo que costaría sin compilar',
        valor: `${sinCompilar(estado)} pasos`,
        explicacion: 'Las mismas llamadas, hechas todas por el intérprete.',
      }
    : null;
}

function piezaDeInterprete({ contador, umbral, apunte, codigo }: Estado, id: IdPieza): PiezaViva | null {
  const base = { id, partes: [], relaciones: [] };
  switch (id) {
    case 'interprete':
      return {
        ...base,
        padre: null,
        nombre: 'El intérprete',
        valor: codigo === null ? 'trabajando' : 'esperando',
        explicacion:
          'Hace la suma mirando de qué clase son los dos datos, y al acabar apunta lo que ha visto.',
        partes: ['interprete/contador', 'interprete/apunte'],
      };
    case 'interprete/contador':
      return {
        ...base,
        padre: 'interprete',
        nombre: 'El contador',
        valor: `${contador} de ${umbral}`,
        explicacion: `Cuenta las llamadas que ha hecho el intérprete desde la última vez que se compiló. Al llegar a ${umbral} se compila la función.`,
        relaciones: [{ tipo: 'controla', hacia: 'codigo', explicacion: 'Decide cuándo se compila.' }],
      };
    case 'interprete/apunte':
      return {
        ...base,
        padre: 'interprete',
        nombre: 'Lo que ha visto',
        valor: HA_VISTO[apunte],
        explicacion: `Un hueco que hay al lado de la suma. Se puede ensanchar, y no se estrecha nunca.${apunte === 'cualquiera' ? ' Con números y textos mezclados se apunta que puede venir cualquier cosa, así que los decimales caben aunque no haya pasado ninguno.' : ''}`,
        relaciones: [
          {
            tipo: 'alimenta',
            hacia: codigo === null ? 'codigo' : 'codigo/supuesto',
            explicacion: 'De aquí sale lo que supone el código.',
          },
        ],
      };
    default:
      return null;
  }
}

function piezaDeCodigo({ codigo, compilaciones, vueltas }: Estado, id: IdPieza): PiezaViva | null {
  const base = { id, partes: [], relaciones: [] };
  if (id === 'codigo')
    return {
      ...base,
      padre: null,
      nombre: 'El código compilado',
      valor: codigo === null ? 'no hay' : 'listo',
      explicacion:
        codigo === null
          ? `Se ha compilado ${veces(compilaciones)} y se ha tirado ${veces(vueltas)}.`
          : `Hace la suma sin intérprete. Se ha compilado ${veces(compilaciones)}.`,
      partes:
        codigo === null
          ? []
          : codigo === 'cualquiera'
            ? ['codigo/supuesto']
            : ['codigo/supuesto', 'codigo/salida'],
    };
  if (codigo === null) return null;
  if (id === 'codigo/supuesto')
    return {
      ...base,
      padre: 'codigo',
      nombre: 'Lo que supone',
      valor: SUPONE[codigo],
      explicacion:
        codigo === 'cualquiera'
          ? 'Llama a una rutina que mira ella la clase de los datos. Es más lento y no se puede equivocar.'
          : 'Lo comprueba antes de sumar. Si se cumple, la suma es una instrucción.',
    };
  if (id === 'codigo/salida' && codigo !== 'cualquiera')
    return {
      ...base,
      padre: 'codigo',
      nombre: 'La salida',
      valor: 'por si no se cumple',
      explicacion: 'Lleva al intérprete con los datos tal como estaban, y el código se tira.',
      relaciones: [
        { tipo: 'apunta', hacia: 'interprete', explicacion: 'Aquí se sigue si falla la comprobación.' },
      ],
    };
  return null;
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const { cola, lugar, hechas } = estado;
  const [raiz = ''] = id.split('/');
  switch (raiz) {
    case 'llamadas': {
      const siguiente = cola[lugar];
      if (id === 'llamadas/siguiente')
        return {
          id,
          padre: 'llamadas',
          nombre: 'La siguiente',
          valor: siguiente === undefined ? 'ninguna' : escribir(siguiente, hechas + 1),
          explicacion: 'La que hará el programa cuando sigas.',
          partes: [],
          relaciones: [],
        };
      return id === 'llamadas'
        ? {
            id,
            padre: null,
            nombre: 'Las llamadas',
            valor: `${hechas} hechas, ${cola.length - lugar} por hacer`,
            explicacion: 'Las veces que el programa llama a `suma`, una detrás de otra.',
            partes: ['llamadas/siguiente'],
            relaciones: [],
          }
        : null;
    }
    case 'interprete':
      return piezaDeInterprete(estado, id);
    case 'codigo':
      return piezaDeCodigo(estado, id);
    case 'gasto':
      return piezaDeGasto(estado, id);
    default:
      return null;
  }
}

const todas = (estado: Estado): readonly IdPieza[] => {
  const con = (id: IdPieza): readonly IdPieza[] => [id, ...(examinar(estado, id)?.partes ?? []).flatMap(con)];
  return RAICES.flatMap(con);
};

const cambiadas = (antes: Estado, ahora: Estado): readonly IdPieza[] =>
  todas(ahora).filter((id) => haCambiado(examinar(antes, id), examinar(ahora, id)));

/** Si el contador ha llegado al umbral, compila con lo que hay apuntado. */
function quizaCompila(estado: Estado): Transicion<Estado, Suceso> {
  const { contador, umbral, apunte } = estado;
  if (contador < umbral || apunte === 'nada') return { estado, sucesos: [] };
  const siguiente = { ...estado, contador: 0, codigo: apunte, compilaciones: estado.compilaciones + 1 };
  return {
    estado: siguiente,
    sucesos: [{ tipo: 'compila', supone: apunte, umbral, piezas: cambiadas(estado, siguiente) }],
  };
}

/** Apunta en la historia la llamada que ha llevado de un estado a otro. */
const recordar = (antes: Estado, ahora: Estado, clase: Clase, como: Hecha['como']): Estado => ({
  ...ahora,
  historia: [
    ...antes.historia,
    {
      clase,
      como,
      suponia: antes.codigo,
      compila: ahora.compilaciones > antes.compilaciones,
      gastado: gastado(ahora),
    },
  ],
});

function llamar(antes: Estado, clase: Clase, lugar: number): Transicion<Estado, Suceso> {
  const hechas = antes.hechas + 1;
  const llamada = escribir(clase, hechas);
  const { codigo } = antes;
  if (codigo !== null && cabe(clase, codigo)) {
    const estado =
      codigo === 'cualquiera'
        ? { ...antes, hechas, lugar, generales: antes.generales + 1 }
        : { ...antes, hechas, lugar, conGuardas: antes.conGuardas + 1 };
    return {
      estado: recordar(antes, estado, clase, codigo === 'cualquiera' ? 'general' : 'con-guardas'),
      sucesos: [{ tipo: 'corre', llamada, supone: codigo, piezas: ['codigo', ...cambiadas(antes, estado)] }],
    };
  }
  const apunte = apuntar(antes.apunte, clase);
  const estado = {
    ...antes,
    hechas,
    lugar,
    apunte,
    codigo: null,
    contador: antes.contador + 1,
    interpretadas: antes.interpretadas + 1,
    vueltas: antes.vueltas + (codigo === null ? 0 : 1),
  };
  const piezas = cambiadas(antes, estado);
  const compilado = quizaCompila(estado);
  const suceso: Suceso =
    codigo === null
      ? {
          tipo: 'interpreta',
          llamada,
          quedan: estado.umbral - estado.contador,
          piezas: ['interprete', ...piezas],
        }
      : { tipo: 'vuelve', llamada, supone: codigo, ahora: apunte, piezas };
  return {
    estado: recordar(antes, compilado.estado, clase, codigo === null ? 'interpreta' : 'vuelve'),
    sucesos: [suceso, ...compilado.sucesos],
  };
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  if (accion.tipo === 'llama') return llamar(estado, accion.clase, estado.lugar);
  const clase = estado.cola[estado.lugar];
  return clase === undefined
    ? { estado, sucesos: [{ tipo: 'no-queda', piezas: ['llamadas'] }] }
    : llamar(estado, clase, estado.lugar + 1);
}

function describir(accion: Accion, estado: Estado): string {
  const clase = accion.tipo === 'llama' ? accion.clase : estado.cola[estado.lugar];
  return clase === undefined ? 'No quedan llamadas' : `Llama a ${escribir(clase, estado.hechas + 1)}`;
}

function narrar(suceso: Suceso): string {
  switch (suceso.tipo) {
    case 'interpreta': {
      const { llamada, quedan } = suceso;
      return `El intérprete hace ${llamada} y apunta qué ha visto.${quedan > 0 ? ` ${quedan === 1 ? 'Falta una llamada' : `Faltan ${quedan} llamadas`} para compilar.` : ''}`;
    }
    case 'compila':
      return `Van ${suceso.umbral}, y se compila la función. El código supone ${SUPONE[suceso.supone]}.`;
    case 'corre':
      return suceso.supone === 'cualquiera'
        ? `El código compilado hace ${suceso.llamada} con la rutina que vale para todo.`
        : `El código comprueba los datos de ${suceso.llamada}, ve que son lo que suponía y los suma.`;
    case 'vuelve':
      return `Con ${suceso.llamada} falla la comprobación. El código se tira y la llamada la hace el intérprete, que ahora tiene apuntado que ha visto ${HA_VISTO[suceso.ahora]}.`;
    case 'no-queda':
      return 'El programa no hace más llamadas. Puedes hacer tú las que quieras.';
  }
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-especular-y-volver',
  iniciar: ({ cola, umbral }) => ({
    cola,
    umbral: Math.max(1, Math.trunc(umbral)),
    hechas: 0,
    historia: [],
    lugar: 0,
    contador: 0,
    apunte: 'nada',
    codigo: null,
    interpretadas: 0,
    conGuardas: 0,
    generales: 0,
    compilaciones: 0,
    vueltas: 0,
  }),
  reducir,
  siguiente: ({ cola, lugar }) => (lugar < cola.length ? { tipo: 'sigue' } : null),
  describir,
  narrar: (suceso) => ({ texto: narrar(suceso), piezas: suceso.piezas }),
  piezas: () => RAICES,
  examinar,
  invariantes: [
    {
      nombre: 'cada llamada la hace el intérprete o el código compilado, y uno solo',
      seCumple: ({ hechas, interpretadas, conGuardas, generales }) =>
        interpretadas + conGuardas + generales === hechas,
    },
    {
      nombre: 'el código compilado supone lo que hay apuntado',
      seCumple: ({ codigo, apunte }) => codigo === null || codigo === apunte,
    },
    {
      nombre: 'se compila una vez más de las que se vuelve, o las mismas si ahora no hay código',
      seCumple: ({ codigo, compilaciones, vueltas }) => compilaciones - vueltas === (codigo === null ? 0 : 1),
    },
    {
      nombre: 'el intérprete no pasa del umbral sin que se compile',
      seCumple: ({ contador, umbral }) => contador < umbral,
    },
    {
      nombre: 'la historia tiene una línea por llamada, y acaba en lo que se ha gastado',
      seCumple: (estado) =>
        estado.historia.length === estado.hechas &&
        (estado.historia.at(-1)?.gastado ?? 0) === gastado(estado),
    },
  ],
};
