/**
 * El programa que escribe el lector y lo que el compilador hace con él.
 *
 * Son sentencias de C sobre los registros de un periférico. Con `volatile`, cada acceso escrito sale por el
 * bus. Sin él, el compilador trata cada registro como una variable corriente: se acuerda de lo que leyó y
 * quita las escrituras que otra tapa.
 */

export const REGISTROS = ['LUCES', 'PONER', 'AVISOS', 'ESTADO', 'DATO'] as const;
export type Registro = (typeof REGISTROS)[number];

export type Sentencia =
  | { readonly tipo: 'escribir'; readonly registro: Registro; readonly valor: number }
  | { readonly tipo: 'poner-bits' | 'quitar-bits'; readonly registro: Registro; readonly bits: number }
  | { readonly tipo: 'leer' | 'tirar'; readonly registro: Registro }
  | { readonly tipo: 'esperar'; readonly registro: Registro; readonly bits: number };

/** De dónde sale un número: estaba en el programa, o se calcula con la copia de lo que se leyó. */
export type Valor =
  | { readonly de: 'una-constante'; readonly valor: number }
  | { readonly de: 'la-copia'; readonly poner: number; readonly quitar: number };

interface EnUnaSentencia {
  readonly registro: Registro;
  /** Lugar de la sentencia de la que viene, contando desde cero. */
  readonly sentencia: number;
}

/** Lo que ejecuta el procesador. Todas menos «decidir» salen por el bus. */
export type Orden = EnUnaSentencia &
  (
    | { readonly hace: 'leer' }
    | { readonly hace: 'preguntar'; readonly bits: number }
    | ({ readonly hace: 'decidir'; readonly bits: number } & Valor)
    /** `quiere` son los bits que el programa pretendía cambiar. Si cambia otros, ha sido sin querer. */
    | ({ readonly hace: 'escribir'; readonly quiere: number } & Valor)
  );

export const MAXIMO_DE_SENTENCIAS = 8;
const MAYOR = 255;

export const enCifras = (numero: number): string =>
  numero < 10 ? String(numero) : `0x${numero.toString(16).padStart(2, '0')}`;

export function escribirSentencia(sentencia: Sentencia): string {
  const { registro } = sentencia;
  switch (sentencia.tipo) {
    case 'escribir':
      return `${registro} = ${enCifras(sentencia.valor)};`;
    case 'poner-bits':
      return `${registro} |= ${enCifras(sentencia.bits)};`;
    case 'quitar-bits':
      return `${registro} &= ~${enCifras(sentencia.bits)};`;
    case 'leer':
      return `x = ${registro};`;
    case 'tirar':
      return `${registro};`;
    case 'esperar':
      return `while ((${registro} & ${enCifras(sentencia.bits)}) == 0) {}`;
  }
}

const NUMERO = '(0x[0-9a-f]+|\\d+)';
const NOMBRE = '([a-z_]\\w*)';

/** Cada forma que se entiende, con los espacios quitados. El primer grupo es el registro y el segundo, el número. */
const FORMAS: readonly (readonly [RegExp, (registro: Registro, numero: number) => Sentencia])[] = [
  [new RegExp(`^x=${NOMBRE};$`, 'iu'), (registro) => ({ tipo: 'leer', registro })],
  [new RegExp(`^${NOMBRE};$`, 'iu'), (registro) => ({ tipo: 'tirar', registro })],
  [new RegExp(`^${NOMBRE}=${NUMERO};$`, 'iu'), (registro, valor) => ({ tipo: 'escribir', registro, valor })],
  [
    new RegExp(`^${NOMBRE}\\|=${NUMERO};$`, 'iu'),
    (registro, bits) => ({ tipo: 'poner-bits', registro, bits }),
  ],
  [
    new RegExp(`^${NOMBRE}&=~${NUMERO};$`, 'iu'),
    (registro, bits) => ({ tipo: 'quitar-bits', registro, bits }),
  ],
  [
    new RegExp(`^while\\(\\(${NOMBRE}&${NUMERO}\\)==0\\)\\{\\}$`, 'iu'),
    (registro, bits) => ({ tipo: 'esperar', registro, bits }),
  ],
];

const esRegistro = (nombre: string): nombre is Registro => REGISTROS.some((registro) => registro === nombre);

function interpretarLinea(linea: string): Sentencia | string {
  const junta = linea.replaceAll(/\s+/gu, '');
  for (const [forma, construir] of FORMAS) {
    const [, nombre = '', cifras = '0'] = forma.exec(junta) ?? [];
    if (nombre === '') continue;
    if (!esRegistro(nombre)) return `no hay ningún registro que se llame «${nombre}».`;
    const numero = Number(cifras);
    if (numero > MAYOR) return `los registros son de 8 bits, así que el número va de 0 a ${MAYOR}.`;
    return construir(nombre, numero);
  }
  return /[;}]$/u.test(junta) ? `no entiendo «${linea.trim()}».` : 'falta el punto y coma.';
}

export type Interpretacion = { readonly programa: readonly Sentencia[] } | { readonly error: string };

/** Lee lo que ha escrito el lector, una sentencia por línea. Si algo no se entiende, dice qué y dónde. */
export function interpretar(texto: string): Interpretacion {
  const programa: Sentencia[] = [];
  for (const [lugar, linea] of texto.split('\n').entries()) {
    if (linea.trim() === '') continue;
    const sentencia = interpretarLinea(linea);
    if (typeof sentencia === 'string') return { error: `Línea ${lugar + 1}: ${sentencia}` };
    programa.push(sentencia);
  }
  if (programa.length === 0) return { error: 'Escribe al menos una sentencia.' };
  if (programa.length > MAXIMO_DE_SENTENCIAS) return { error: 'Como mucho, ocho sentencias.' };
  return { programa };
}

const TAL_CUAL: Valor = { de: 'la-copia', poner: 0, quitar: 0 };

function cambiar(valor: Valor, sentencia: { tipo: 'poner-bits' | 'quitar-bits'; bits: number }): Valor {
  const { tipo, bits } = sentencia;
  const pone = tipo === 'poner-bits';
  if (valor.de === 'una-constante') {
    return { de: 'una-constante', valor: pone ? valor.valor | bits : valor.valor & ~bits };
  }
  const poner = pone ? valor.poner | bits : valor.poner & ~bits;
  const quitar = pone ? valor.quitar & ~bits : valor.quitar | bits;
  return { de: 'la-copia', poner, quitar };
}

/** Si se cambian los ocho bits, lo que hubiera antes da igual y el resultado se sabe sin leer. */
const simplificar = (valor: Valor): Valor =>
  valor.de === 'la-copia' && (valor.poner | valor.quitar) === MAYOR
    ? { de: 'una-constante', valor: valor.poner }
    : valor;

const esElMismo = (uno: Valor, otro: Valor): boolean =>
  uno.de === 'una-constante'
    ? otro.de === 'una-constante' && uno.valor === otro.valor
    : otro.de === 'la-copia' && uno.poner === otro.poner && uno.quitar === otro.quitar;

/** Una escritura con `=` quiere decidir la palabra entera, salvo en AVISOS, donde un 0 no toca nada. */
const loQueQuiere = (registro: Registro, valor: number): number => (registro === 'AVISOS' ? valor : MAYOR);

/** Cada acceso, tal como está escrito. */
function alPieDeLaLetra(programa: readonly Sentencia[]): readonly Orden[] {
  return programa.flatMap((escrita, sentencia): readonly Orden[] => {
    const { registro } = escrita;
    const leer: Orden = { hace: 'leer', registro, sentencia };
    switch (escrita.tipo) {
      case 'leer':
      case 'tirar':
        return [leer];
      case 'esperar':
        return [{ hace: 'preguntar', registro, bits: escrita.bits, sentencia }];
      case 'escribir':
        return [escribirConstante(registro, escrita.valor, sentencia)];
      case 'poner-bits':
      case 'quitar-bits':
        return [
          leer,
          { hace: 'escribir', registro, ...cambiar(TAL_CUAL, escrita), quiere: escrita.bits, sentencia },
        ];
    }
  });
}

const escribirConstante = (registro: Registro, valor: number, sentencia: number): Orden => ({
  hace: 'escribir',
  registro,
  de: 'una-constante',
  valor,
  quiere: loQueQuiere(registro, valor),
  sentencia,
});

/** Si alguno de los bits que se esperan está a 1 sin necesidad de mirar, el bucle sobra. */
const seSabeQueSale = (valor: Valor, bits: number): boolean =>
  ((valor.de === 'una-constante' ? valor.valor : valor.poner) & bits) !== 0;

/** Mientras compila, además de las órdenes hay que recordar quién usa cada valor leído: «x = LUCES;». */
type Paso = Orden | (EnUnaSentencia & { readonly hace: 'usar' } & Valor);

/** Lo que hace un compilador que cree que los registros son variables: no vuelve a leer lo que ya sabe. */
function sinRepetirAccesos(programa: readonly Sentencia[]): readonly Paso[] {
  const sabido = new Map<Registro, Valor>();
  const ordenes: Paso[] = [];
  const averiguar = (registro: Registro, sentencia: number): Valor => {
    const valor = sabido.get(registro);
    if (valor !== undefined) return valor;
    ordenes.push({ hace: 'leer', registro, sentencia });
    sabido.set(registro, TAL_CUAL);
    return TAL_CUAL;
  };
  for (const [sentencia, escrita] of programa.entries()) {
    const { registro } = escrita;
    switch (escrita.tipo) {
      case 'tirar':
        break;
      case 'leer':
        ordenes.push({ hace: 'usar', registro, ...averiguar(registro, sentencia), sentencia });
        break;
      case 'esperar': {
        const valor = averiguar(registro, sentencia);
        if (seSabeQueSale(valor, escrita.bits)) break;
        ordenes.push({ hace: 'decidir', registro, bits: escrita.bits, ...valor, sentencia });
        break;
      }
      case 'escribir':
        if (esElMismo(sabido.get(registro) ?? TAL_CUAL, { de: 'una-constante', valor: escrita.valor })) break;
        ordenes.push(escribirConstante(registro, escrita.valor, sentencia));
        sabido.set(registro, { de: 'una-constante', valor: escrita.valor });
        break;
      case 'poner-bits':
      case 'quitar-bits': {
        const antes = averiguar(registro, sentencia);
        const valor = simplificar(cambiar(antes, escrita));
        if (esElMismo(antes, valor)) break;
        ordenes.push({ hace: 'escribir', registro, ...valor, quiere: escrita.bits, sentencia });
        sabido.set(registro, valor);
        break;
      }
    }
  }
  return ordenes;
}

/** Quita cada escritura que otra tapa más adelante, si en medio no hay una espera de la que quizá no se salga. */
function sinEscriturasTapadas(ordenes: readonly Paso[]): readonly Paso[] {
  const pendientes = new Map<Registro, number>();
  const quedan: Paso[] = [];
  for (const orden of ordenes.toReversed()) {
    if (orden.hace === 'decidir') pendientes.clear();
    if (orden.hace !== 'escribir') {
      quedan.push(orden);
      continue;
    }
    const lugar = pendientes.get(orden.registro);
    const tapa = lugar === undefined ? undefined : quedan[lugar];
    if (lugar !== undefined && tapa?.hace === 'escribir') {
      quedan[lugar] = { ...tapa, quiere: tapa.quiere | orden.quiere };
      continue;
    }
    pendientes.set(orden.registro, quedan.length);
    quedan.push(orden);
  }
  return quedan.toReversed();
}

/** Quita las lecturas de las que ya no depende nada, y las marcas de quién usaba cada valor. */
function sinLecturasInutiles(ordenes: readonly Paso[]): readonly Orden[] {
  const hacenFalta = new Set(
    ordenes.flatMap((paso) => ('de' in paso && paso.de === 'la-copia' ? [paso.registro] : [])),
  );
  return ordenes.flatMap((paso) => {
    if (paso.hace === 'usar') return [];
    return paso.hace === 'leer' && !hacenFalta.has(paso.registro) ? [] : [paso];
  });
}

export const compilar = (programa: readonly Sentencia[], conVolatile: boolean): readonly Orden[] =>
  conVolatile
    ? alPieDeLaLetra(programa)
    : sinLecturasInutiles(sinEscriturasTapadas(sinRepetirAccesos(programa)));

/** El número que se obtiene, sabiendo lo que se leyó del registro. */
export const calcular = (valor: Valor, copia: number): number =>
  valor.de === 'una-constante' ? valor.valor : (copia & ~valor.quitar) | valor.poner;
