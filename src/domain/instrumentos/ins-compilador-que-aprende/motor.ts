/** Un estante de compiladores del lenguaje arroba. Cada uno se hace compilando una fuente con otro del estante. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Motor, PiezaViva, RelacionViva, Transicion } from '#dominio/laboratorios/nucleo/motor.ts';
import { FUENTES, NUMERO_DE, TODAS_LAS_FUENTES } from './fuentes.ts';
import type { IdFuente, Letra } from './fuentes.ts';

/** Quién ha escrito el código máquina de un archivo. Dos compiladores no lo escriben igual. */
export type Mano = 'gcc' | 'clang' | 'python';

export interface Binario {
  readonly nombre: string;
  readonly hace: 'compila' | 'saluda';
  readonly conoce: readonly Letra[];
  /** Si lleva dentro lo de mandar recuerdos, o si ya los manda. */
  readonly recuerdos: boolean;
  /** Quién ha escrito su código. */
  readonly mano: Mano;
  /** Quién remata el código de lo que él compila. */
  readonly remata: Mano;
  readonly fuente: IdFuente | null;
  readonly por: string | null;
  /** Lo que se sabe de él sin haberlo hecho en la mesa. */
  readonly origen: string | null;
}

export interface Comparacion {
  readonly uno: string;
  readonly otro: string;
  readonly iguales: boolean;
}

export type Accion =
  | { readonly tipo: 'sigue' }
  | {
      readonly tipo: 'compila';
      readonly fuente: IdFuente;
      readonly con: string;
      /** Cómo se llama lo que sale; si no se dice, uno libre. */
      readonly nombre: string | null;
    }
  | { readonly tipo: 'compara'; readonly uno: string; readonly otro: string };

export interface Configuracion {
  readonly estante: readonly Binario[];
  readonly guion: readonly Accion[];
}

export interface Estado {
  readonly estante: readonly Binario[];
  /** De la más antigua a la más reciente. */
  readonly comparaciones: readonly Comparacion[];
  readonly guion: readonly Accion[];
}

interface ConPiezas {
  readonly piezas: readonly IdPieza[];
}

export type Suceso =
  | ({ readonly tipo: 'compilado'; readonly binario: Binario } & ConPiezas)
  | ({
      readonly tipo: 'no-la-conoce';
      readonly con: string;
      readonly fuente: IdFuente;
      readonly letra: Letra;
    } & ConPiezas)
  | ({ readonly tipo: 'dos-veces'; readonly con: string; readonly fuente: IdFuente } & ConPiezas)
  | ({
      readonly tipo: 'comparados';
      readonly comparacion: Comparacion;
      readonly manos: readonly [Mano, Mano];
    } & ConPiezas)
  | { readonly tipo: 'no-hace-falta'; readonly porque: string };

/** Los que caben a la vista. */
export const SITIO = 9;

const NOMBRES = ['uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'] as const;

const delEstante = (estado: Estado, nombre: string): Binario | undefined =>
  estado.estante.find((uno) => uno.nombre === nombre);

/** Los bytes, en cuatro letras. Salen iguales si hacen lo mismo y los ha escrito la misma mano. */
export function huella({ hace, conoce, recuerdos, mano }: Binario): string {
  const dicho = [hace, conoce.toSorted().join(''), recuerdos ? 'recuerdos' : 'nada', mano].join('/');
  let suma = 0x811c;
  for (const letra of dicho) suma = ((suma ^ (letra.codePointAt(0) ?? 0)) * 0x0193) & 0xffff;
  return suma.toString(16).padStart(4, '0');
}

const conComillas = (nombre: string): string => `\`${nombre}\``;
const archivo = (fuente: IdFuente): string => conComillas(FUENTES[fuente].archivo);
const letras = (cuales: readonly Letra[]): string => cuales.map((letra) => `@${letra}`).join(', ');

/** Lo que sale por la pantalla al ejecutar el programa que saluda. */
export const saludo = ({ recuerdos }: Binario): string =>
  recuerdos ? '«recuerdos del compilador» y «hola»' : '«hola»';

/** Lo que se escribe al compilar una fuente con un compilador que conoce todas sus letras. */
export function compilar(fuente: IdFuente, con: Binario, nombre: string): Binario {
  const { conoce } = FUENTES[fuente];
  return {
    nombre,
    hace: conoce === null ? 'saluda' : 'compila',
    conoce: conoce ?? [],
    recuerdos: con.recuerdos || fuente === 'con-recuerdos',
    mano: con.remata,
    // Los que salen de estas fuentes rematan todos con gcc.
    remata: 'gcc',
    fuente,
    por: con.nombre,
    origen: null,
  };
}

function piezaDeFuente({ estante }: Estado, id: IdFuente): PiezaViva {
  const { linea, que, usa } = FUENTES[id];
  return {
    id: `fuentes/${id}`,
    padre: 'fuentes',
    nombre: archivo(id),
    valor: linea,
    explicacion: `${que} Hace falta un compilador que conozca ${letras(usa)}.`,
    partes: [],
    relaciones: estante
      .filter(({ fuente }) => fuente === id)
      .map(({ nombre, por }) => ({
        tipo: 'transforma',
        hacia: `estante/${nombre}`,
        explicacion:
          por === null ? 'Salió de aquí antes de empezar.' : `Lo ha compilado ${conComillas(por)}.`,
      })),
  };
}

const PARTES = ['letras', 'bytes'] as const;

function piezaDeBinario(estado: Estado, binario: Binario): PiezaViva {
  const { nombre, hace, fuente, por, origen } = binario;
  const id: IdPieza = `estante/${nombre}`;
  const hecho =
    fuente === null || por === null
      ? (origen ?? '')
      : `Lo ha hecho ${conComillas(por)} con ${archivo(fuente)}.`;
  const relaciones: RelacionViva[] = [];
  if (por !== null && delEstante(estado, por) !== undefined)
    relaciones.push({ tipo: 'necesita', hacia: `estante/${por}`, explicacion: 'Lo ha compilado él.' });
  for (const { uno, otro, iguales } of estado.comparaciones)
    if (iguales && (uno === nombre || otro === nombre))
      relaciones.push({
        tipo: 'equivale',
        hacia: `estante/${uno === nombre ? otro : uno}`,
        explicacion: 'Se han comparado y son los mismos bytes.',
      });
  return {
    id,
    padre: 'estante',
    nombre: conComillas(nombre),
    valor: hace === 'compila' ? 'un compilador' : `escribe ${saludo(binario)}`,
    explicacion:
      hace === 'compila' ? `${hecho} Se puede compilar con él.` : `${hecho} Es lo que sale al ejecutarlo.`,
    partes: hace === 'compila' ? PARTES.map((parte): IdPieza => `${id}/${parte}`) : [`${id}/bytes`],
    relaciones,
  };
}

function parteDeBinario(binario: Binario, parte: string): PiezaViva | null {
  const { nombre, hace, conoce, mano } = binario;
  const base = { id: `estante/${nombre}/${parte}`, padre: `estante/${nombre}`, partes: [], relaciones: [] };
  if (parte === 'letras' && hace === 'compila')
    return {
      ...base,
      nombre: 'Las letras que conoce',
      valor: letras(conoce),
      explicacion: `Las cambia por ${conoce.map((letra) => NUMERO_DE[letra]).join(', ')}. Los números están en el código máquina, aunque en su fuente no salgan.`,
    };
  if (parte === 'bytes')
    return {
      ...base,
      nombre: 'Sus bytes',
      valor: huella(binario),
      explicacion:
        mano === 'python'
          ? 'Es un programa de Python, y no se parece a ninguno de los otros.'
          : `Cuatro cifras que resumen el archivo entero. Los ha escrito ${mano}. Dos archivos con las mismas cifras son iguales byte a byte.`,
    };
  return null;
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  const [grupo, cual, parte, ...resto] = id.split('/');
  if (resto.length > 0) return null;
  if (grupo === 'fuentes' && cual !== undefined) {
    const fuente = TODAS_LAS_FUENTES.find((una) => una === cual);
    return fuente === undefined || parte !== undefined ? null : piezaDeFuente(estado, fuente);
  }
  if (grupo === 'estante' && cual !== undefined) {
    const binario = delEstante(estado, cual);
    if (binario === undefined) return null;
    return parte === undefined ? piezaDeBinario(estado, binario) : parteDeBinario(binario, parte);
  }
  switch (id) {
    case 'fuentes':
      return {
        id,
        padre: null,
        nombre: 'Lo que se puede leer',
        valor: `${TODAS_LAS_FUENTES.length} fuentes`,
        explicacion: 'Los programas en arroba. De cada uno se enseña la línea que lo distingue.',
        partes: TODAS_LAS_FUENTES.map((una): IdPieza => `fuentes/${una}`),
        relaciones: [],
      };
    case 'estante':
      return {
        id,
        padre: null,
        nombre: 'Lo que se puede ejecutar',
        valor: `${estado.estante.length} en el estante`,
        explicacion:
          'Los compiladores y los programas ya compilados. Por fuera solo se ve quién los ha hecho y con qué.',
        partes: estado.estante.map(({ nombre }): IdPieza => `estante/${nombre}`),
        relaciones: [],
      };
    case 'comparacion': {
      const ultima = estado.comparaciones.at(-1);
      if (ultima === undefined) return null;
      return {
        id,
        padre: null,
        nombre: 'La comparación',
        valor: `${conComillas(ultima.uno)} y ${conComillas(ultima.otro)}, ${ultima.iguales ? 'iguales' : 'distintos'}`,
        explicacion: 'Lo que dice `cmp`, que mira dos archivos byte a byte.',
        partes: [],
        relaciones: [ultima.uno, ultima.otro].map((nombre) => ({
          tipo: 'describe',
          hacia: `estante/${nombre}`,
          explicacion: 'Es uno de los dos.',
        })),
      };
    }
    default:
      return null;
  }
}

/** La comparación no está hasta que se hace la primera. */
const raices = ({ comparaciones }: Estado): readonly IdPieza[] => [
  'fuentes',
  'estante',
  ...(comparaciones.length === 0 ? [] : ['comparacion']),
];

const todas = (estado: Estado): readonly IdPieza[] => {
  const con = (id: IdPieza): readonly IdPieza[] => [id, ...(examinar(estado, id)?.partes ?? []).flatMap(con)];
  return raices(estado).flatMap(con);
};

const cambiadas = (antes: Estado, ahora: Estado): readonly IdPieza[] =>
  todas(ahora).filter((id) => haCambiado(examinar(antes, id), examinar(ahora, id)));

const quieto = (estado: Estado, porque: string): Transicion<Estado, Suceso> => ({
  estado,
  sucesos: [{ tipo: 'no-hace-falta', porque }],
});

function compila(
  estado: Estado,
  fuente: IdFuente,
  con: string,
  pedido: string | null,
): Transicion<Estado, Suceso> {
  const compilador = delEstante(estado, con);
  if (compilador === undefined) return quieto(estado, `En el estante no hay ningún ${conComillas(con)}.`);
  if (compilador.hace !== 'compila')
    return quieto(estado, `El programa ${conComillas(con)} saluda. Con él no se puede compilar nada.`);
  const letra = FUENTES[fuente].usa.find((una) => !compilador.conoce.includes(una));
  if (letra !== undefined)
    return {
      estado,
      sucesos: [
        {
          tipo: 'no-la-conoce',
          con,
          fuente,
          letra,
          piezas: [`estante/${con}/letras`, `fuentes/${fuente}`],
        },
      ],
    };
  // Reconoce la línea del bucle y mete detrás sus líneas, que en esta fuente ya estaban.
  if (fuente === 'con-recuerdos' && compilador.recuerdos)
    return {
      estado,
      sucesos: [{ tipo: 'dos-veces', con, fuente, piezas: [`estante/${con}`, `fuentes/${fuente}`] }],
    };
  if (estado.estante.length >= SITIO)
    return quieto(estado, 'El estante está lleno. Vuelve al principio de la historia para seguir probando.');
  const libre = (uno: string): boolean => delEstante(estado, uno) === undefined;
  const nombre = pedido !== null && libre(pedido) ? pedido : NOMBRES.find(libre);
  if (nombre === undefined) return quieto(estado, 'No quedan nombres.');
  const binario = compilar(fuente, compilador, nombre);
  const siguiente = { ...estado, estante: [...estado.estante, binario] };
  return {
    estado: siguiente,
    sucesos: [{ tipo: 'compilado', binario, piezas: cambiadas(estado, siguiente) }],
  };
}

function compara(estado: Estado, uno: string, otro: string): Transicion<Estado, Suceso> {
  const primero = delEstante(estado, uno);
  const segundo = delEstante(estado, otro);
  if (primero === undefined || segundo === undefined)
    return quieto(estado, 'Para comparar hacen falta dos archivos del estante.');
  if (uno === otro)
    return quieto(estado, `Cualquier archivo es igual que él mismo, también ${conComillas(uno)}.`);
  const ya = estado.comparaciones.some(
    (una) => (una.uno === uno && una.otro === otro) || (una.uno === otro && una.otro === uno),
  );
  if (ya) return quieto(estado, `Ya se han comparado ${conComillas(uno)} y ${conComillas(otro)}.`);
  const comparacion = { uno, otro, iguales: huella(primero) === huella(segundo) };
  const siguiente = { ...estado, comparaciones: [...estado.comparaciones, comparacion] };
  return {
    estado: siguiente,
    sucesos: [
      {
        tipo: 'comparados',
        comparacion,
        manos: [primero.mano, segundo.mano],
        piezas: cambiadas(estado, siguiente),
      },
    ],
  };
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  switch (accion.tipo) {
    case 'sigue': {
      const [primera, ...guion] = estado.guion;
      return primera === undefined
        ? quieto(estado, 'La historia acaba aquí. Compila tú lo que quieras con lo que hay en el estante.')
        : reducir({ ...estado, guion }, primera);
    }
    case 'compila':
      return compila(estado, accion.fuente, accion.con, accion.nombre);
    case 'compara':
      return compara(estado, accion.uno, accion.otro);
  }
}

function describir(accion: Accion, estado: Estado): string {
  switch (accion.tipo) {
    case 'sigue': {
      const [primera] = estado.guion;
      return primera === undefined ? 'No queda nada en la lista' : describir(primera, estado);
    }
    case 'compila':
      return `Compila ${archivo(accion.fuente)} con ${conComillas(accion.con)}`;
    case 'compara':
      return `Compara ${conComillas(accion.uno)} con ${conComillas(accion.otro)}`;
  }
}

function narrarComparacion({ uno, otro, iguales }: Comparacion, [una, otra]: readonly [Mano, Mano]): string {
  const pareja = `${conComillas(uno)} y ${conComillas(otro)}`;
  if (iguales) return `Los archivos ${pareja} son iguales, byte a byte.`;
  if (una !== otra)
    return `Los archivos ${pareja} son distintos. No quiere decir que hagan cosas distintas, porque no los ha escrito el mismo.`;
  return `Los archivos ${pareja} son distintos. Los dos los ha escrito ${una}, así que uno hace algo que el otro no.`;
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-compilador-que-aprende',
  iniciar: ({ estante, guion }) => ({ estante, guion, comparaciones: [] }),
  reducir,
  siguiente: ({ guion }) => (guion.length === 0 ? null : { tipo: 'sigue' }),
  describir,
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'compilado': {
        const { binario, piezas } = suceso;
        const { nombre, hace, fuente, por, mano } = binario;
        const de = fuente === null ? '' : ` ${archivo(fuente)}`;
        return {
          texto:
            hace === 'saluda'
              ? `Con ${conComillas(por ?? '')} se compila${de} y sale ${conComillas(nombre)}. Al ejecutarlo escribe ${saludo(binario)}.`
              : `Con ${conComillas(por ?? '')} se compila${de} y sale ${conComillas(nombre)}, un compilador. Su código máquina lo ha escrito ${mano}.`,
          piezas,
        };
      }
      case 'no-la-conoce': {
        const { con, fuente, letra, piezas } = suceso;
        return {
          texto: `El compilador ${conComillas(con)} lee ${archivo(fuente)}, llega a \`@${letra}\` y no la conoce. Se para ahí y no sale nada.`,
          piezas,
        };
      }
      case 'dos-veces': {
        const { con, fuente, piezas } = suceso;
        return {
          texto: `En lo que escribe ${conComillas(con)} a partir de ${archivo(fuente)}, unas líneas salen dos veces, y con dos cosas que se llaman igual gcc no lo acepta. No sale nada.`,
          piezas,
        };
      }
      case 'comparados':
        return { texto: narrarComparacion(suceso.comparacion, suceso.manos), piezas: suceso.piezas };
      case 'no-hace-falta':
        return { texto: suceso.porque };
    }
  },
  piezas: raices,
  examinar,
  invariantes: [
    {
      nombre: 'cada archivo lo ha hecho un compilador que conocía todas las letras de su fuente',
      seCumple: ({ estante }) =>
        estante.every(({ fuente, por }) => {
          const padre = estante.find(({ nombre }) => nombre === por);
          if (fuente === null || padre === undefined) return por === null;
          return FUENTES[fuente].usa.every((letra) => padre.conoce.includes(letra));
        }),
    },
    {
      nombre: 'los recuerdos vienen de la fuente que los manda o del compilador con el que se ha hecho',
      seCumple: ({ estante }) =>
        estante.every(({ fuente, por, recuerdos }) => {
          if (fuente === null || por === null) return true;
          const heredados = estante.find(({ nombre }) => nombre === por)?.recuerdos ?? false;
          return recuerdos === (heredados || fuente === 'con-recuerdos');
        }),
    },
    {
      nombre: 'no hay dos archivos con el mismo nombre',
      seCumple: ({ estante }) => new Set(estante.map(({ nombre }) => nombre)).size === estante.length,
    },
  ],
};
