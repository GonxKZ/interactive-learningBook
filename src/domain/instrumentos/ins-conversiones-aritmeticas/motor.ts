/**
 * Una cuenta entre dos números de tipos distintos, `a < b` o `a + b`, y lo que hace el compilador antes de calcularla: pasa
 * los pequeños a `int`, elige un tipo para los dos y convierte lo que haga falta. Mira los tipos y nunca los valores.
 */
import type { IdPieza } from '../../compartido/identificadores.ts';
import { haCambiado } from '../../laboratorios/nucleo/motor.ts';
import type { Motor, Narracion, PiezaViva, RelacionViva } from '../../laboratorios/nucleo/motor.ts';
import { comparar, deTexto, racional } from '../../numeros/racional.ts';
import type { Racional } from '../../numeros/racional.ts';
import {
  bitsDe,
  caben,
  cifrasDe,
  comoNumero,
  convertir,
  declarar,
  enElPapel,
  esReal,
  limitesDe,
  llevaSigno,
  mezclar,
  operar,
  promocionar,
  TIPOS,
} from './mezcla.ts';
import type { Mezcla, Operacion, Plataforma, Resultado, Tipo } from './mezcla.ts';

export const NOMBRES = ['a', 'b'] as const;
export type Nombre = (typeof NOMBRES)[number];

export interface Variable {
  readonly tipo: Tipo;
  /** Tal como se escribe: «−1», «16777217», «0,5». */
  readonly numero: string;
}
export interface Configuracion extends Readonly<Record<Nombre, Variable>> {
  readonly plataforma: Plataforma;
  readonly operacion: Operacion;
}

export interface Operando {
  /** El tipo con el que se ha declarado, y lo que se ha escrito. */
  readonly declarado: Tipo;
  readonly escrito: Racional;
  /** Lo que es ahora, a mitad de la cuenta. */
  readonly tipo: Tipo;
  readonly valor: Racional;
}

/** Lo que falta por hacer, en orden. */
export const FASES = ['escrita', 'promocionada', 'elegida', 'convertida', 'calculada'] as const;
export type Fase = (typeof FASES)[number];

export interface Estado extends Readonly<Record<Nombre, Operando>> {
  readonly plataforma: Plataforma;
  readonly operacion: Operacion;
  readonly fase: Fase;
  readonly mezcla: Mezcla | null;
  readonly resultado: Resultado | null;
}

export type Accion =
  { readonly tipo: 'seguir' } | { readonly tipo: 'declarar'; readonly nombre: Nombre; readonly como: Tipo };

interface Cambio {
  readonly nombre: Nombre;
  readonly de: Tipo;
  readonly a: Tipo;
  readonly antes: Racional;
  readonly despues: Racional;
}
export type Suceso =
  | { readonly tipo: 'promocion'; readonly hayReal: boolean; readonly cambios: readonly Cambio[] }
  | { readonly tipo: 'eleccion'; readonly tipos: readonly [Tipo, Tipo]; readonly mezcla: Mezcla }
  | {
      readonly tipo: 'conversion';
      readonly comun: Tipo;
      readonly cambios: readonly Cambio[];
      readonly plataforma: Plataforma;
    }
  | {
      readonly tipo: 'cuenta';
      readonly operacion: Operacion;
      readonly resultado: Resultado;
      readonly papel: Racional | boolean;
      readonly escritos: readonly [Racional, Racional];
    }
  | { readonly tipo: 'terminada' }
  | {
      readonly tipo: 'declarada';
      readonly nombre: Nombre;
      readonly como: Tipo;
      readonly valor: Racional;
      /** Lo que se ve distinto al volver a empezar. */
      readonly cambian: readonly IdPieza[];
    }
  | { readonly tipo: 'no-cabe'; readonly nombre: Nombre; readonly como: Tipo; readonly escrito: Racional };

/* Lo que se hace -------------------------------------------------------------------------------------- */

const recien = (tipo: Tipo, escrito: Racional, plataforma: Plataforma): Operando => ({
  declarado: tipo,
  escrito,
  tipo,
  valor: declarar(tipo, escrito, plataforma) ?? racional(0n),
});

/** Sin empezar: cada uno, como se declaró. */
const alPrincipio = (
  { plataforma, operacion }: Pick<Estado, 'plataforma' | 'operacion'>,
  a: Operando,
  b: Operando,
): Estado => ({ plataforma, operacion, a, b, fase: 'escrita', mezcla: null, resultado: null });

export function iniciar(configuracion: Configuracion): Estado {
  const { plataforma } = configuracion;
  const nuevo = ({ tipo, numero }: Variable): Operando =>
    recien(tipo, deTexto(numero) ?? racional(0n), plataforma);
  return alPrincipio(configuracion, nuevo(configuracion.a), nuevo(configuracion.b));
}

/** Cambia de tipo a los que haga falta, y dice cuáles han sido. */
function pasar(estado: Estado, aCual: (tipo: Tipo) => Tipo) {
  const cambiar = ({ tipo, valor, ...resto }: Operando): Operando => {
    const nuevo = aCual(tipo);
    return {
      ...resto,
      tipo: nuevo,
      valor: nuevo === tipo ? valor : convertir(valor, nuevo, estado.plataforma),
    };
  };
  const [a, b] = [cambiar(estado.a), cambiar(estado.b)];
  const cambios = [
    { nombre: 'a', antes: estado.a, despues: a } as const,
    { nombre: 'b', antes: estado.b, despues: b } as const,
  ].flatMap(({ nombre, antes, despues }): readonly Cambio[] =>
    antes.tipo === despues.tipo
      ? []
      : [{ nombre, de: antes.tipo, a: despues.tipo, antes: antes.valor, despues: despues.valor }],
  );
  return { a, b, cambios };
}

function dar(estado: Estado): { readonly estado: Estado; readonly sucesos: readonly Suceso[] } {
  const { a, b, plataforma, operacion, fase } = estado;
  const mezcla = estado.mezcla ?? mezclar(a.tipo, b.tipo, plataforma);
  switch (fase) {
    case 'escrita': {
      const hayReal = esReal(a.tipo) || esReal(b.tipo);
      const { cambios, ...pasados } = pasar(estado, hayReal ? (tipo) => tipo : promocionar);
      return {
        estado: { ...estado, ...pasados, fase: 'promocionada' },
        sucesos: [{ tipo: 'promocion', hayReal, cambios }],
      };
    }
    case 'promocionada':
      return {
        estado: { ...estado, mezcla, fase: 'elegida' },
        sucesos: [{ tipo: 'eleccion', tipos: [a.tipo, b.tipo], mezcla }],
      };
    case 'elegida': {
      const { cambios, ...pasados } = pasar(estado, () => mezcla.comun);
      return {
        estado: { ...estado, ...pasados, fase: 'convertida' },
        sucesos: [{ tipo: 'conversion', comun: mezcla.comun, cambios, plataforma }],
      };
    }
    case 'convertida': {
      const resultado = operar(operacion, a.valor, b.valor, mezcla.comun, plataforma);
      return {
        estado: { ...estado, resultado, fase: 'calculada' },
        sucesos: [
          {
            tipo: 'cuenta',
            operacion,
            resultado,
            papel: enElPapel(operacion, a.escrito, b.escrito),
            escritos: [a.escrito, b.escrito],
          },
        ],
      };
    }
    case 'calculada':
      return { estado, sucesos: [{ tipo: 'terminada' }] };
  }
}

function reducir(estado: Estado, accion: Accion) {
  if (accion.tipo === 'seguir') return dar(estado);
  const { nombre, como } = accion;
  const { escrito } = estado[nombre];
  const valor = declarar(como, escrito, estado.plataforma);
  if (valor === null) return { estado, sucesos: [{ tipo: 'no-cabe', nombre, como, escrito } as const] };
  const deNuevo = ({ declarado, escrito: suyo }: Operando): Operando =>
    recien(declarado, suyo, estado.plataforma);
  const nuevo = recien(como, escrito, estado.plataforma);
  const despues =
    nombre === 'a'
      ? alPrincipio(estado, nuevo, deNuevo(estado.b))
      : alPrincipio(estado, deNuevo(estado.a), nuevo);
  const cambian = LAS_QUE_CAMBIAN.filter((id) => haCambiado(examinar(estado, id), examinar(despues, id)));
  return { estado: despues, sucesos: [{ tipo: 'declarada', nombre, como, valor, cambian } as const] };
}

/* Lo que se cuenta ------------------------------------------------------------------------------------- */

const enCodigo = (texto: string): string => `\`${texto}\``;
const iguales = (una: Racional, otra: Racional): boolean => comparar(una, otra) === 0;

function contarPromocion({ hayReal, cambios }: Extract<Suceso, { tipo: 'promocion' }>): string {
  if (hayReal)
    return 'Hay un número de coma flotante, y entonces los enteros pequeños no se promocionan antes.';
  if (cambios.length === 0) return 'Ninguno de los dos es menor que un `int`, y no hay nada que promocionar.';
  return cambios
    .map(
      ({ nombre, de, despues }) =>
        `\`${nombre}\` es un ${enCodigo(de)} y pasa a \`int\`. Sigue valiendo ${comoNumero(despues)}.`,
    )
    .join(' ');
}

function contarEleccion({
  tipos: [a, b],
  mezcla: { comun, regla },
}: Extract<Suceso, { tipo: 'eleccion' }>): string {
  const [ganador, otro] = [enCodigo(comun), enCodigo(comun === a ? b : a)];
  switch (regla) {
    case 'iguales':
      return `Los dos son ya ${ganador}, y en ese tipo se hace la cuenta.`;
    case 'real':
      return `Entre los dos gana ${ganador}, que es el que más abarca.`;
    case 'rango':
      return `Los dos llevan signo o no lo lleva ninguno, así que gana el de más rango, ${ganador}.`;
    case 'sin-signo':
      return `${ganador} no lleva signo, y su rango no es menor que el de ${otro}. Gana él.`;
    case 'caben':
      return `${ganador} lleva signo y tiene más rango, y en él caben todos los ${otro}. Gana él.`;
    case 'ninguno-sirve': {
      const [con, sin] = llevaSigno(a) ? [a, b] : [b, a];
      return `${enCodigo(con)} tiene más rango, pero mide lo mismo que ${enCodigo(sin)} y no caben en él todos los suyos. Los dos pasan a ${ganador}.`;
    }
  }
}

function contarCambio({ nombre, de, a, antes, despues }: Cambio, plataforma: Plataforma): string {
  const cual = `\`${nombre}\``;
  if (iguales(antes, despues))
    return `${cual} pasa a ${enCodigo(a)} y sigue valiendo ${comoNumero(despues)}.`;
  if (esReal(a)) {
    return `En un ${enCodigo(a)} hay ${cifrasDe(a)} bits para las cifras. ${comoNumero(antes)} necesita más, y \`${nombre}\` se queda en ${comoNumero(despues)}.`;
  }
  const bits = bitsDe(a, plataforma);
  const comoSeLee = `sin signo valen ${comoNumero(antes)} más 2${bits === 64 ? '⁶⁴' : '³²'}, que es ${comoNumero(despues)}.`;
  // Un entero que se alarga repite su signo en los bits nuevos. Los que tenía son los de antes, y ya no son todos.
  return !esReal(de) && bitsDe(de, plataforma) < bits
    ? `En un ${enCodigo(a)} no hay negativos. ${cual} se alarga primero a ${bits} bits, y los de delante se rellenan con unos. Leídos ${comoSeLee}`
    : `En un ${enCodigo(a)} no hay negativos. Los bits de ${cual} son los mismos, y leídos ${comoSeLee}`;
}

const enPalabras = (cierto: boolean): string => (cierto ? 'verdadero' : 'falso');

/** La cuenta con los números que se escribieron: «−1 < 1», «−2 + 1». */
export const escrita = (operacion: Operacion, [a, b]: readonly [Racional, Racional]): string => {
  const signo = { '<': '<', '==': '==', '+': '+', '-': '−', '*': '×' }[operacion];
  const segundo = comoNumero(b);
  return `${comoNumero(a)} ${signo} ${segundo.startsWith('−') && operacion !== '<' && operacion !== '==' ? `(${segundo})` : segundo}`;
};

/** Si la máquina dice lo mismo que se diría en un papel. */
export function coinciden(resultado: Resultado, papel: Racional | boolean): boolean {
  if (resultado.clase === 'cierto') return resultado.valor === papel;
  return resultado.clase === 'numero' && typeof papel !== 'boolean' && iguales(resultado.valor, papel);
}

function contarCuenta({
  operacion,
  resultado,
  papel,
  escritos,
}: Extract<Suceso, { tipo: 'cuenta' }>): string {
  const cuenta = enCodigo(`a ${operacion} b`);
  const enElDePapel = `En un papel, ${escrita(operacion, escritos)} es ${typeof papel === 'boolean' ? enPalabras(papel) : comoNumero(papel)}`;
  switch (resultado.clase) {
    case 'cierto':
      return `${cuenta} es ${enPalabras(resultado.valor)}. ${enElDePapel}${resultado.valor === papel ? ', y coinciden' : ''}.`;
    case 'numero':
      return `${cuenta} vale ${comoNumero(resultado.valor)} y es un ${enCodigo(resultado.tipo)}. ${enElDePapel}${coinciden(resultado, papel) ? ', y coinciden' : ''}.`;
    case 'sin-definir':
      return `El resultado no cabe en un ${enCodigo(resultado.tipo)}, y C++ no dice qué pasa entonces. ${enElDePapel}.`;
    case 'infinito':
      return `Se sale del mayor ${enCodigo(resultado.tipo)} y queda en infinito. ${enElDePapel}.`;
  }
}

const deLosQueCambian = (cambios: readonly Cambio[]): readonly IdPieza[] =>
  cambios.flatMap(({ nombre }) => [nombre, idDeFicha(nombre)]);

/** Por qué no se puede declarar así. Un entero de más de 64 bits no tiene ningún tipo. */
export const porQueNoVale = (como: Tipo, escrito: Racional): string =>
  !esReal(como) && escrito.d === 1n
    ? `${comoNumero(escrito)} no cabe en ningún entero de C++, y esa línea no se puede compilar.`
    : `${comoNumero(escrito)} no cabe en un ${enCodigo(como)}, y C++ no dice qué queda.`;

function narrar(suceso: Suceso): Narracion {
  switch (suceso.tipo) {
    case 'promocion':
      return { texto: contarPromocion(suceso), piezas: deLosQueCambian(suceso.cambios) };
    case 'eleccion':
      return { texto: contarEleccion(suceso), piezas: ['comun'] };
    case 'conversion': {
      const { cambios, comun, plataforma } = suceso;
      return {
        texto:
          cambios.length === 0
            ? `Los dos son ya ${enCodigo(comun)}, y no hay nada que convertir.`
            : cambios.map((cambio) => contarCambio(cambio, plataforma)).join(' '),
        piezas: deLosQueCambian(cambios),
      };
    }
    case 'cuenta':
      return { texto: contarCuenta(suceso), piezas: ['resultado'] };
    case 'terminada':
      return { texto: 'La cuenta ya está hecha.' };
    case 'declarada':
      return {
        texto: `\`${suceso.nombre}\` se declara ahora como ${enCodigo(suceso.como)} y vale ${comoNumero(suceso.valor)}. La cuenta vuelve a empezar.`,
        piezas: suceso.cambian,
      };
    case 'no-cabe':
      return {
        texto: `${porQueNoVale(suceso.como, suceso.escrito)} \`${suceso.nombre}\` sigue como estaba.`,
      };
  }
}

function describir(accion: Accion, { fase }: Estado): string {
  if (accion.tipo === 'declarar') return `Declara \`${accion.nombre}\` como ${enCodigo(accion.como)}`;
  switch (fase) {
    case 'escrita':
      return 'Pasa a `int` los que son más pequeños';
    case 'promocionada':
      return 'Elige un tipo para los dos';
    case 'elegida':
      return 'Convierte los dos a ese tipo';
    case 'convertida':
      return 'Hace la cuenta';
    case 'calculada':
      return 'Sigue, aunque la cuenta ya está hecha';
  }
}

/* Lo que se examina -------------------------------------------------------------------------------------- */

export const idDeTipo = (tipo: Tipo): IdPieza => `tipos/${tipo.replaceAll(' ', '-')}`;
/** El hueco en el que se pone una variable para declararla con ese tipo. */
export const idDeHueco = (tipo: Tipo, nombre: Nombre): IdPieza => `${idDeTipo(tipo)}/${nombre}`;
const huecosDe = (tipo: Tipo): readonly IdPieza[] => NOMBRES.map((nombre) => idDeHueco(tipo, nombre));
/** La que se mueve por el tablero, y está siempre en el tipo que tiene ahora la variable. */
export const idDeFicha = (nombre: Nombre): IdPieza => `ficha-${nombre}`;
const LAS_QUE_CAMBIAN: readonly IdPieza[] = [
  ...NOMBRES.flatMap((nombre) => [nombre, idDeFicha(nombre)]),
  'comun',
  'resultado',
  ...TIPOS.flatMap((tipo) => [idDeTipo(tipo), ...huecosDe(tipo)]),
];

function examinarOperando(estado: Estado, nombre: Nombre): PiezaViva {
  const { declarado, escrito, tipo, valor } = estado[nombre];
  const [cual, suyo] = [enCodigo(nombre), enCodigo(tipo)];
  const cambiado = iguales(escrito, valor) ? '' : ` Se escribió ${comoNumero(escrito)}.`;
  const relaciones: RelacionViva[] = [
    { tipo: 'alimenta', hacia: 'resultado', explicacion: 'Es uno de los dos números de la cuenta.' },
  ];
  return {
    id: nombre,
    padre: null,
    nombre: cual,
    valor: `${suyo}, ${comoNumero(valor)}`,
    explicacion:
      tipo === declarado
        ? `Una variable de tipo ${suyo}.${cambiado}`
        : `La variable es de tipo ${enCodigo(declarado)} y no cambia. Para la cuenta se hace una copia de tipo ${suyo}.${cambiado}`,
    partes: [],
    relaciones,
  };
}

const examinarFicha = (estado: Estado, nombre: Nombre): PiezaViva => ({
  id: idDeFicha(nombre),
  padre: idDeTipo(estado[nombre].tipo),
  nombre: `La ficha de \`${nombre}\``,
  valor: `en ${enCodigo(estado[nombre].tipo)}`,
  explicacion: `Está en el tipo que tiene ahora \`${nombre}\`. Para declararla con otro, toca uno de sus huecos.`,
  partes: [],
  relaciones: [],
});

const quienEsta = (estado: Estado, tipo: Tipo): readonly Nombre[] =>
  NOMBRES.filter((uno) => estado[uno].tipo === tipo);

function examinarTipo(estado: Estado, tipo: Tipo): PiezaViva {
  const { plataforma } = estado;
  const bits = bitsDe(tipo, plataforma);
  const limites = esReal(tipo) ? null : limitesDe(tipo, plataforma);
  const dondeCambia = tipo === 'long' || tipo === 'unsigned long';
  return {
    id: idDeTipo(tipo),
    padre: 'tipos',
    nombre: enCodigo(tipo),
    valor:
      limites === null
        ? `${bits} bits, ${esReal(tipo) ? cifrasDe(tipo) : 0} para las cifras`
        : `${bits} bits, de ${comoNumero(racional(limites.menor))} a ${comoNumero(racional(limites.mayor))}`,
    explicacion:
      limites === null
        ? 'Llega mucho más lejos que cualquier entero, y a cambio se salta números cuando se le acaban las cifras.'
        : dondeCambia
          ? 'En Linux y en macOS de 64 bits mide 64 bits, y en Windows de 64 bits, 32.'
          : tipo === 'char'
            ? 'En una cuenta nunca se usa tal cual. Antes pasa a `int`.'
            : 'Mide lo mismo en Linux, en macOS y en Windows de 64 bits.',
    partes: NOMBRES.map((nombre) =>
      estado[nombre].tipo === tipo ? idDeFicha(nombre) : idDeHueco(tipo, nombre),
    ),
    relaciones: quienEsta(estado, tipo).map((nombre) => ({
      tipo: 'describe',
      hacia: nombre,
      explicacion: 'Dice qué números caben en ella.',
    })),
  };
}

/** Si ya está ahí la ficha, no hay hueco. */
function examinarHueco(estado: Estado, tipo: Tipo, nombre: Nombre): PiezaViva | null {
  const { declarado, tipo: ahora } = estado[nombre];
  if (ahora === tipo) return null;
  return {
    id: idDeHueco(tipo, nombre),
    padre: idDeTipo(tipo),
    nombre: `El hueco de \`${nombre}\` en ${enCodigo(tipo)}`,
    valor: declarado === tipo ? 'de aquí ha salido' : 'libre',
    explicacion: `Si se pone ahí, \`${nombre}\` se declara como ${enCodigo(tipo)}.`,
    partes: [],
    relaciones: [],
  };
}

function examinarComun({ mezcla, a, b }: Estado): PiezaViva {
  return {
    id: 'comun',
    padre: null,
    nombre: 'Tipo común',
    valor: mezcla === null ? 'sin elegir' : enCodigo(mezcla.comun),
    explicacion:
      mezcla === null
        ? 'La suma o la comparación se hace con dos números del mismo tipo. Falta elegir cuál.'
        : contarEleccion({ tipo: 'eleccion', tipos: [a.tipo, b.tipo], mezcla }),
    termino: 'conversiones-aritmeticas-habituales',
    partes: [],
    relaciones: NOMBRES.map((nombre) => ({
      tipo: 'controla',
      hacia: nombre,
      explicacion: 'A él se convierte antes de la cuenta.',
    })),
  };
}

export function comoResultado(resultado: Resultado | null): string {
  switch (resultado?.clase) {
    case undefined:
      return 'sin calcular';
    case 'cierto':
      return enPalabras(resultado.valor);
    case 'numero':
      return comoNumero(resultado.valor);
    case 'sin-definir':
      return 'sin definir';
    case 'infinito':
      return resultado.negativo ? '−∞' : '∞';
  }
}

function examinarResultado({ resultado, operacion, a, b }: Estado): PiezaViva {
  const papel = enElPapel(operacion, a.escrito, b.escrito);
  return {
    id: 'resultado',
    padre: null,
    nombre: enCodigo(`a ${operacion} b`),
    valor: comoResultado(resultado),
    explicacion:
      resultado === null
        ? 'Se calcula al final, cuando los dos son del mismo tipo.'
        : `En un papel, ${escrita(operacion, [a.escrito, b.escrito])} es ${typeof papel === 'boolean' ? enPalabras(papel) : comoNumero(papel)}.`,
    partes: [],
    relaciones: [{ tipo: 'necesita', hacia: 'comun', explicacion: 'La cuenta se hace en ese tipo.' }],
  };
}

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  if (id === 'a' || id === 'b') return examinarOperando(estado, id);
  const deQuien = NOMBRES.find((nombre) => idDeFicha(nombre) === id);
  if (deQuien !== undefined) return examinarFicha(estado, deQuien);
  if (id === 'comun') return examinarComun(estado);
  if (id === 'resultado') return examinarResultado(estado);
  if (id === 'tipos') {
    return {
      id,
      padre: null,
      nombre: 'Los tipos',
      valor: estado.plataforma === 'linux' ? 'en Linux' : 'en Windows',
      explicacion: 'Ordenados por su rango, y los que llevan signo a la izquierda.',
      partes: TIPOS.map(idDeTipo),
      relaciones: [],
    };
  }
  for (const tipo of TIPOS) {
    if (idDeTipo(tipo) === id) return examinarTipo(estado, tipo);
    const nombre = NOMBRES.find((uno) => idDeHueco(tipo, uno) === id);
    if (nombre !== undefined) return examinarHueco(estado, tipo, nombre);
  }
  return null;
}

export const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-conversiones-aritmeticas',
  iniciar,
  reducir,
  siguiente: ({ fase }) => (fase === 'calculada' ? null : { tipo: 'seguir' }),
  describir,
  narrar,
  piezas: () => ['a', 'b', 'comun', 'resultado', 'tipos'],
  examinar,
  invariantes: [
    {
      nombre: 'cada número cabe en el tipo que tiene',
      seCumple: ({ a, b, plataforma }) =>
        caben(a.valor, a.tipo, plataforma) && caben(b.valor, b.tipo, plataforma),
    },
    {
      nombre: 'al hacer la cuenta los dos son del mismo tipo',
      seCumple: ({ a, b, resultado }) => resultado === null || a.tipo === b.tipo,
    },
  ],
};
