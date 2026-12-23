/** Las piezas de la mesa `coma-flotante`: qué es cada cosa que se ve, cuánto vale y con qué se relaciona. */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Cifra } from '#dominio/anatomia/anatomia.ts';
import type { PiezaViva, RelacionViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { bitDe, decimal, mascara, potenciaDeDos } from '../comun/bits.ts';
import { BITS_DE_MAS, type Avisos, type Etapa, type Separado } from '../comun/camino.ts';
import {
  decodificar,
  FORMATOS,
  legible,
  siguienteEnLaRegla,
  valorDe,
  type FormatoFlotante,
} from '../comun/flotante.ts';
import {
  cientifica,
  decimalCompleto,
  dividirRacionales,
  enPocasCifras,
  porPotenciaDeDos,
  restarRacionales,
  type Racional,
} from '../comun/racional.ts';
import type { EstadoDeFlotante, Linea, VariableViva } from './estado.ts';
import {
  censoHasta,
  formatoDe,
  huecoDe,
  mirarCuenta,
  recorrido,
  variable,
  ZONAS,
  type CuentaMirada,
  type Zona,
} from './programa.ts';
import {
  conBitsDeMas,
  enBinario,
  enHexadecimal,
  escribirLinea,
  NOMBRES_DE_MODO,
  NOMBRES_DE_TIPO,
} from './textos.ts';

type Resto = Partial<
  Pick<PiezaViva, 'partes' | 'relaciones' | 'cifras' | 'termino' | 'ingles' | 'categoria'>
>;

function pieza(
  id: IdPieza,
  padre: IdPieza | null,
  nombre: string,
  valor: string,
  explicacion: string,
  resto: Resto = {},
): PiezaViva {
  return { id, padre, nombre, valor, explicacion, partes: [], relaciones: [], ...resto };
}

const relacion = (tipo: RelacionViva['tipo'], hacia: IdPieza, explicacion: string): RelacionViva => ({
  tipo,
  hacia,
  explicacion,
});

const SIN_CALCULAR = 'sin calcular';

/** Una cifra de un número. Los formatos de 8 bits y bfloat16 siguen las reglas de la norma, pero no están en ella. */
const cifra = (f: FormatoFlotante, nombre: string, valor: string): Cifra => ({
  nombre,
  valor,
  categoria: f === FORMATOS.bfloat16 || f === FORMATOS['ocho-bits'] ? 'implementacion' : 'norma',
});

const hayCuentas = ({ lineas }: EstadoDeFlotante): boolean => lineas.some(({ clase }) => clase === 'cuenta');

export function raices(estado: EstadoDeFlotante): readonly IdPieza[] {
  const cuentas = hayCuentas(estado);
  return [
    'programa',
    ...estado.variables.map(({ nombre }) => `var-${nombre}`),
    ...(cuentas && estado.porDentro ? ['camino'] : []),
    ...(cuentas ? ['regla', 'avisos'] : []),
    ...(recorrido(estado) === null ? [] : ['censo']),
    'formato',
  ];
}

/* El programa -------------------------------------------------------------------------------------- */

const lineaDe = (numero: number): IdPieza => `programa/linea-${numero + 1}`;

function programa({ lineas, linea }: EstadoDeFlotante): PiezaViva {
  const actual = lineas[linea];
  return pieza(
    'programa',
    null,
    'Programa',
    actual === undefined ? 'terminado' : `en \`${escribirLinea(actual)}\``,
    'Las líneas se ejecutan de arriba abajo, y cada resultado se redondea antes de usarlo en la siguiente.',
    { partes: lineas.map((_, numero) => lineaDe(numero)) },
  );
}

function estadoDeLinea(estado: EstadoDeFlotante, numero: number, linea: Linea): string {
  const respuesta = estado.respuestas[numero] ?? null;
  if (respuesta !== null) return respuesta ? 'vale 1, es cierto' : 'vale 0, es falso';
  if (numero < estado.linea) return 'hecha';
  if (numero > estado.linea) return 'pendiente';
  if (linea.clase === 'siguiente' && estado.vueltas > 0)
    return `hecha ${estado.vueltas} de ${linea.veces} veces`;
  return estado.cuenta?.linea === numero ? 'a medias' : 'es la que toca';
}

const EXPLICACION_DE_LINEA: Readonly<Record<Linea['clase'], string>> = {
  cuenta: 'Hace la cuenta exacta, la redondea a un número del formato y guarda ese número.',
  copia: 'Copia los bits. Aquí no se redondea nada.',
  compara: 'Pregunta si los dos lados son el mismo número. No mira si están cerca.',
  siguiente: 'Suma 1 al patrón de bits, como si fuera un entero, para pasar por todos uno a uno.',
};

function examinarLinea(estado: EstadoDeFlotante, id: IdPieza): PiezaViva | null {
  const numero = Number(/^programa\/linea-([1-9]\d*)$/u.exec(id)?.[1] ?? 0) - 1;
  const linea = estado.lineas[numero];
  if (linea === undefined) return null;
  const lee =
    linea.clase === 'cuenta' || linea.clase === 'compara'
      ? [linea.a, linea.b]
      : linea.clase === 'copia'
        ? [linea.de]
        : [linea.en];
  return pieza(
    id,
    'programa',
    `Línea ${numero + 1}`,
    `\`${escribirLinea(linea)}\`: ${estadoDeLinea(estado, numero, linea)}`,
    EXPLICACION_DE_LINEA[linea.clase],
    {
      relaciones: [
        ...[...new Set(lee)].map((nombre) =>
          relacion('describe', `var-${nombre}`, `Lee el número que guarda \`${nombre}\`.`),
        ),
        ...(linea.clase === 'compara'
          ? []
          : [relacion('alimenta', `var-${linea.en}`, `Guarda en \`${linea.en}\` el resultado.`)]),
      ],
    },
  );
}

/* Las variables y sus bits ------------------------------------------------------------------------ */

const CLASES = {
  cero: 'Es un cero. Tiene signo, pero 0 y −0 son iguales al compararlos.',
  subnormal:
    'Es un subnormal: está tan cerca del cero que ya no puede llevar un 1 delante, y tiene menos cifras.',
  normal: 'Es un número normal, con un 1 delante de la coma que no hace falta guardar.',
  infinito: 'Es un infinito: el resultado pasó del mayor número, se dividió entre cero o se escribió así.',
  nan: 'No es un número. Sale de una cuenta sin respuesta y contagia a todo lo que lo use.',
} as const;

/** Con todas sus cifras si caben en una línea; si no, las que caben y cuántas son. */
function todasLasCifras(valor: Racional): string {
  const completo = decimalCompleto(valor);
  if (completo === null) return `${valor.num}/${valor.den}, que no se acaba nunca en decimal`;
  if (completo.length <= 80) return completo;
  const cuantas = completo.replace(/^[−0,.]+/u, '').replace(/\D/gu, '').length;
  return `${cientifica(valor, 20)}… (${cuantas} cifras)`;
}

const enSeco = (valor: Racional): string => enPocasCifras(valor, 3);

function cifrasDeVariable(
  f: FormatoFlotante,
  { escrito, patron, exacto }: VariableViva,
): PiezaViva['cifras'] {
  const escritas = escrito === null ? [] : [cifra(f, 'Se escribió', escrito.replace('.', ','))];
  if (patron === null) return escritas;
  const valor = valorDe(f, patron);
  if (valor === null) return escritas;
  const vecino = siguienteEnLaRegla(f, patron & ~f.bitSigno, 1);
  const suyo = valorDe(f, patron & ~f.bitSigno);
  const otro = vecino === null ? null : valorDe(f, vecino);
  return [
    ...escritas,
    cifra(f, 'Se guarda exactamente', todasLasCifras(valor)),
    ...(exacto === null
      ? []
      : [
          cifra(f, 'Sin redondear nunca', enSeco(exacto)),
          cifra(f, 'Error acumulado', enSeco(restarRacionales(valor, exacto))),
        ]),
    ...(suyo === null || otro === null
      ? []
      : [cifra(f, 'Hasta el siguiente número', enSeco(restarRacionales(otro, suyo)))]),
  ];
}

type Campo = 'signo' | 'exponente' | 'fraccion';
const CAMPOS: readonly Campo[] = ['signo', 'exponente', 'fraccion'];

/** Qué bits son de cada campo: desde el más bajo, y cuántos. */
function lugarDe(
  { anchura, bitsExponente, bitsFraccion }: FormatoFlotante,
  campo: Campo,
): readonly [number, number] {
  if (campo === 'signo') return [anchura - 1, 1];
  return campo === 'exponente' ? [bitsFraccion, bitsExponente] : [0, bitsFraccion];
}

function examinarVariable(estado: EstadoDeFlotante, id: IdPieza): PiezaViva | null {
  const [, nombre = '', campo, posicion] =
    /^var-([a-z0-9]+)(?:\/(signo|exponente|fraccion)(?:\/bit-(0|[1-9]\d?))?)?$/u.exec(id) ?? [];
  const una = variable(estado, nombre);
  if (una === undefined) return null;
  const f = formatoDe(estado);
  const raiz = `var-${nombre}`;
  if (campo === undefined) return laVariable(estado, f, raiz, una);
  if (campo !== 'signo' && campo !== 'exponente' && campo !== 'fraccion') return null;
  const [desde, cuantos] = lugarDe(f, campo);
  const bits = una.patron === null ? null : (una.patron >> BigInt(desde)) & mascara(cuantos);
  if (posicion === undefined) return elCampo(estado, f, `${raiz}/${campo}`, raiz, campo, una.patron, bits);
  const numero = Number(posicion);
  if (!estado.porDentro || campo === 'signo' || numero < desde || numero >= desde + cuantos) return null;
  return elBit(f, id, `${raiz}/${campo}`, campo, numero, una.patron);
}

function laVariable(estado: EstadoDeFlotante, f: FormatoFlotante, id: IdPieza, una: VariableViva): PiezaViva {
  const { nombre, patron } = una;
  return pieza(
    id,
    null,
    `Variable ${nombre}`,
    patron === null ? 'sin valor todavía' : `${legible(f, patron)} = \`${enHexadecimal(f, patron)}\``,
    patron === null
      ? 'Ninguna línea ha guardado nada en ella todavía.'
      : CLASES[decodificar(f, patron).clase],
    {
      partes: CAMPOS.map((campo) => `${id}/${campo}`),
      cifras: cifrasDeVariable(f, una) ?? [],
      relaciones: estado.lineas.flatMap((linea, numero) =>
        (linea.clase === 'cuenta' || linea.clase === 'compara') && (linea.a === nombre || linea.b === nombre)
          ? [relacion('alimenta', lineaDe(numero), `La línea \`${escribirLinea(linea)}\` la usa.`)]
          : [],
      ),
    },
  );
}

function elCampo(
  { porDentro }: EstadoDeFlotante,
  f: FormatoFlotante,
  id: IdPieza,
  padre: IdPieza,
  campo: Campo,
  patron: bigint | null,
  bits: bigint | null,
): PiezaViva {
  const [desde, cuantos] = lugarDe(f, campo);
  const partes =
    porDentro && campo !== 'signo'
      ? Array.from({ length: cuantos }, (_, k): IdPieza => `${id}/bit-${desde + k}`)
      : [];
  const escritos =
    bits === null
      ? SIN_CALCULAR
      : `\`${bits
          .toString(2)
          .padStart(cuantos, '0')
          .replace(/(?<=.)(?=(?:.{4})+$)/gu, ' ')}\``;
  switch (campo) {
    case 'signo':
      return pieza(
        id,
        padre,
        'Signo',
        bits === null ? SIN_CALCULAR : bits === 0n ? '`0`, positivo' : '`1`, negativo',
        'Va aparte de los demás bits. Para cambiar de signo un número basta con cambiar este.',
      );
    case 'exponente': {
      const suyo = patron === null ? null : decodificar(f, patron);
      return pieza(
        id,
        padre,
        'Exponente',
        escritos,
        suyo === null
          ? 'Dice en qué ventana, entre dos potencias de dos, está el número.'
          : explicarExponente(f, suyo.clase, suyo.escrito, suyo.exponente),
        { partes, termino: 'exponente-sesgado' },
      );
    }
    case 'fraccion': {
      const suyo = patron === null ? null : decodificar(f, patron);
      const conUno = suyo?.clase === 'normal';
      return pieza(
        id,
        padre,
        'Fracción',
        escritos,
        suyo === null || suyo.clase === 'infinito' || suyo.clase === 'nan'
          ? 'Las cifras de detrás de la coma, en binario. En un `NaN` llevan una marca, y en un infinito son todas 0.'
          : `Las cifras de detrás de la coma. Con ${conUno ? 'el 1 que no se guarda' : 'un 0 delante, porque no es normal,'} forman el significando, que es ${enBinario(suyo.significando, f.bitsFraccion)} en binario.`,
        { partes, termino: 'significando' },
      );
    }
  }
}

function explicarExponente(f: FormatoFlotante, clase: string, escrito: number, exponente: number): string {
  if (clase === 'infinito' || clase === 'nan')
    return 'Todos los bits a 1: no es un número corriente, sino un infinito o un `NaN`.';
  if (clase === 'cero' || clase === 'subnormal')
    return `Todos los bits a 0: es cero o un subnormal, y el número se multiplica por ${potenciaDeDos(f.eMin)}.`;
  return `Pone ${escrito}. Se le quitan ${f.sesgo} y queda ${decimal(BigInt(exponente))}: el número se multiplica por ${potenciaDeDos(exponente)}.`;
}

function elBit(
  f: FormatoFlotante,
  id: IdPieza,
  padre: IdPieza,
  campo: 'exponente' | 'fraccion',
  posicion: number,
  patron: bigint | null,
): PiezaViva {
  const peso =
    campo === 'exponente'
      ? `Pesa ${2 ** (posicion - f.bitsFraccion)} en el exponente. Si el número es normal antes y después, cambiarlo lo multiplica o lo divide por ${potenciaDeDos(2 ** (posicion - f.bitsFraccion))}.`
      : `Pesa ${potenciaDeDos(posicion - f.bitsFraccion)} en el significando, donde el 1 de delante pesa 1.`;
  return pieza(
    id,
    padre,
    `Bit ${posicion}`,
    patron === null ? SIN_CALCULAR : String(bitDe(patron, posicion)),
    peso,
  );
}

/* El camino de la cuenta -------------------------------------------------------------------------- */

/** Las etapas ya hechas de la cuenta que hay a la vista. */
const hechasDe = (mirada: CuentaMirada | null): readonly Etapa[] =>
  mirada?.etapas.slice(0, mirada.hechas) ?? [];

const buscar = <Cual extends Etapa['etapa']>(
  etapas: readonly Etapa[],
  cual: Cual,
): Extract<Etapa, { etapa: Cual }> | undefined =>
  etapas.find((una): una is Extract<Etapa, { etapa: Cual }> => una.etapa === cual);

const PARTES_DEL_CAMINO = ['camino/a', 'camino/b', 'camino/exponente', 'camino/registro'] as const;
const BITS_DE_MAS_EN_ORDEN = ['guarda', 'redondeo', 'pegajoso'] as const;

const TITULOS: Readonly<Record<Etapa['etapa'], string>> = {
  separar: 'separados los campos',
  regla: 'resuelta con una regla',
  alinear: 'alineados los significandos',
  operar: 'hecha la operación con enteros',
  normalizar: 'con un 1 delante de la coma',
  redondear: 'redondeado',
  juntar: 'terminado',
};

function camino(mirada: CuentaMirada | null): PiezaViva {
  const ultima = hechasDe(mirada).at(-1);
  return pieza(
    'camino',
    null,
    'Camino de la cuenta',
    ultima === undefined || mirada === null
      ? 'sin empezar'
      : `\`${escribirLinea(mirada.linea)}\`: ${TITULOS[ultima.etapa]}`,
    'Lo que hace el circuito: separar los campos, alinear, operar con enteros, normalizar, redondear y juntar.',
    { partes: PARTES_DEL_CAMINO, categoria: 'ilustracion' },
  );
}

function operandoDelCamino(mirada: CuentaMirada | null, cual: 'a' | 'b'): PiezaViva {
  const id = `camino/${cual}`;
  const etapas = hechasDe(mirada);
  const separada = buscar(etapas, 'separar');
  const nombre = `Operando ${cual === 'a' ? 'izquierdo' : 'derecho'}`;
  if (mirada === null || separada === undefined)
    return pieza(
      id,
      'camino',
      nombre,
      SIN_CALCULAR,
      'El significando de un operando, con el 1 de delante puesto.',
    );
  const f = mirada.entrada.formato;
  const suyo: Separado = separada[cual];
  const desde = relacion('describe', `var-${mirada.linea[cual]}`, `Viene de \`${mirada.linea[cual]}\`.`);
  if (suyo.clase === 'infinito' || suyo.clase === 'nan')
    return pieza(
      id,
      'camino',
      nombre,
      suyo.clase === 'nan' ? '`NaN`' : 'infinito',
      'No tiene un significando con el que operar.',
      { relaciones: [desde] },
    );
  const alineada = buscar(etapas, 'alinear');
  const valor =
    alineada === undefined
      ? enBinario(suyo.significando, f.bitsFraccion)
      : conBitsDeMas(f, alineada.grande === cual ? alineada.quieto : alineada.movido);
  const movido = alineada !== undefined && alineada.grande !== cual ? alineada.distancia : 0;
  return pieza(
    id,
    'camino',
    nombre,
    `\`${valor}\``,
    movido > 0
      ? `Se ha corrido ${movido} a la derecha para que cada bit quede debajo del que pesa lo mismo.`
      : 'El significando como un entero, con el 1 de delante si el número es normal.',
    { relaciones: [desde, relacion('alimenta', 'camino/registro', 'Entra en la operación con enteros.')] },
  );
}

function exponenteDelCamino(etapas: readonly Etapa[]): PiezaViva {
  const conExponente = etapas.findLast((una) => 'exponente' in una);
  const separada = buscar(etapas, 'separar');
  const valor =
    conExponente !== undefined && 'exponente' in conExponente
      ? decimal(BigInt(conExponente.exponente))
      : separada === undefined
        ? SIN_CALCULAR
        : `${decimal(BigInt(separada.a.exponente))} y ${decimal(BigInt(separada.b.exponente))}`;
  return pieza(
    'camino/exponente',
    'camino',
    'Exponente del resultado',
    valor,
    'Al sumar o restar, el mayor de los dos. Al multiplicar, su suma, y al dividir, su resta. Cambia si hay que correr el significando.',
  );
}

function registroDelCamino(mirada: CuentaMirada | null): PiezaViva {
  const etapas = hechasDe(mirada);
  const [operada, normalizada, redondeada] = [
    buscar(etapas, 'operar'),
    buscar(etapas, 'normalizar'),
    buscar(etapas, 'redondear'),
  ];
  const f = mirada?.entrada.formato;
  const valor = ((): string => {
    if (f === undefined) return SIN_CALCULAR;
    if (redondeada !== undefined) return `\`${enBinario(redondeada.significando, f.bitsFraccion)}\``;
    if (normalizada !== undefined) return `\`${conBitsDeMas(f, normalizada.registro)}\``;
    return operada === undefined
      ? SIN_CALCULAR
      : `\`${enBinario(operada.registro, f.bitsFraccion + operada.bitsDeMas)}\``;
  })();
  return pieza(
    'camino/registro',
    'camino',
    'Registro del resultado',
    valor,
    'Donde sale el resultado de operar con enteros. Tiene más bits de los que caben al final, y por eso hay que redondear.',
    {
      partes: BITS_DE_MAS_EN_ORDEN.map((cual): IdPieza => `camino/registro/${cual}`),
      relaciones: [
        relacion('alimenta', 'regla', 'Redondearlo es elegir una de las dos marcas entre las que cae.'),
      ],
    },
  );
}

const PAPEL = {
  guarda:
    'El primer bit que no cabe. Vale medio hueco: si está a 0, el resultado queda más cerca de la marca de la que ha salido, que de las dos es la más próxima al cero.',
  redondeo: 'El segundo bit que no cabe. Con el pegajoso, distingue un empate de lo que pasa de la mitad.',
  pegajoso:
    'Está a 1 si por detrás se ha caído algún 1, por lejos que estuviera. Uno solo basta, porque para redondear da igual cuánto era.',
} as const;

function bitDeMas(etapas: readonly Etapa[], cual: (typeof BITS_DE_MAS_EN_ORDEN)[number]): PiezaViva {
  const normalizada = buscar(etapas, 'normalizar');
  const lugar = BITS_DE_MAS - 1 - BITS_DE_MAS_EN_ORDEN.indexOf(cual);
  return pieza(
    `camino/registro/${cual}`,
    'camino/registro',
    `Bit ${cual === 'pegajoso' ? cual : `de ${cual}`}`,
    normalizada === undefined ? SIN_CALCULAR : String(bitDe(normalizada.registro, lugar)),
    PAPEL[cual],
    cual === 'guarda'
      ? { ingles: 'guard bit' }
      : cual === 'redondeo'
        ? { ingles: 'round bit' }
        : { ingles: 'sticky bit' },
  );
}

/* La regla con los números que existen ------------------------------------------------------------- */

interface EnLaRegla {
  readonly abajo: bigint;
  readonly arriba: bigint;
  readonly exacto: Racional;
  /** El que se ha quedado; `null` si aún no se ha redondeado. */
  readonly elegido: bigint | null;
}

/** Lo que se sabe de la regla: nada hasta que se ha operado, y cuál se elige, al terminar. */
export function reglaDe(estado: EstadoDeFlotante): EnLaRegla | null {
  const mirada = mirarCuenta(estado);
  const hueco = huecoDe(estado);
  if (mirada === null || hueco === null) return null;
  const etapas = hechasDe(mirada);
  const ultima = etapas.at(-1);
  if (buscar(etapas, 'operar') === undefined && ultima?.etapa !== 'regla') return null;
  const elegido = ultima?.etapa === 'juntar' || ultima?.etapa === 'regla' ? ultima.patron : null;
  return { ...hueco, elegido };
}

/** Qué parte del hueco ha recorrido el resultado exacto desde la marca de abajo: de 0 a 1. */
export function lugarEnElHueco(estado: EstadoDeFlotante): Racional | null {
  const regla = reglaDe(estado);
  if (regla === null) return null;
  const f = formatoDe(estado);
  const [abajo, arriba] = [valorDe(f, regla.abajo), valorDe(f, regla.arriba)];
  if (abajo === null || arriba === null) return null;
  return dividirRacionales(restarRacionales(regla.exacto, abajo), restarRacionales(arriba, abajo));
}

function laRegla(estado: EstadoDeFlotante): PiezaViva {
  const regla = reglaDe(estado);
  const f = formatoDe(estado);
  const partes = ['regla/abajo', 'regla/exacto', 'regla/arriba', 'regla/elegido'];
  const explicacion =
    'Cada marca es un número que existe en este formato. Entre dos marcas no hay ninguno, y el hueco se hace el doble de ancho en cada ventana, que va de una potencia de dos a la siguiente.';
  if (regla === null)
    return pieza('regla', null, 'Regla', SIN_CALCULAR, explicacion, {
      partes,
    });
  const [abajo, arriba] = [valorDe(f, regla.abajo), valorDe(f, regla.arriba)];
  const justo = regla.abajo === regla.arriba;
  return pieza(
    'regla',
    null,
    'Regla',
    justo
      ? `cae justo en ${legible(f, regla.abajo)}`
      : `cae entre ${legible(f, regla.abajo)} y ${legible(f, regla.arriba)}`,
    explicacion,
    {
      partes,
      cifras:
        justo || abajo === null || arriba === null
          ? []
          : [cifra(f, 'Ancho del hueco', enSeco(restarRacionales(arriba, abajo)))],
    },
  );
}

function enLaRegla(estado: EstadoDeFlotante, id: IdPieza): PiezaViva | null {
  const regla = reglaDe(estado);
  const f = formatoDe(estado);
  const marca = (
    nombre: string,
    patron: bigint | undefined | null,
    explicacion: string,
    resto: Resto = {},
  ): PiezaViva =>
    pieza(
      id,
      'regla',
      nombre,
      patron === undefined || patron === null ? SIN_CALCULAR : legible(f, patron),
      explicacion,
      resto,
    );
  switch (id) {
    case 'regla/abajo':
      return marca(
        'Marca de abajo',
        regla?.abajo,
        'El mayor número del formato que no pasa del resultado exacto.',
      );
    case 'regla/arriba':
      return marca('Marca de arriba', regla?.arriba, 'El menor número del formato que no se queda corto.');
    case 'regla/exacto':
      return pieza(
        id,
        'regla',
        'Resultado exacto',
        regla === null ? SIN_CALCULAR : todasLasCifras(regla.exacto),
        'Lo que daría la cuenta con infinitas cifras. Si no cae en una marca, no se puede guardar.',
      );
    case 'regla/elegido': {
      const patron = regla?.elegido;
      const valor = patron === undefined || patron === null ? null : valorDe(f, patron);
      const error = valor === null || regla === null ? null : restarRacionales(valor, regla.exacto);
      const ultima = hechasDe(mirarCuenta(estado)).at(-1);
      const volcado = ultima?.etapa === 'juntar' && ultima.cierre === 'volcado';
      return marca(
        'Número que se queda',
        patron,
        volcado
          ? 'Los subnormales están apagados, así que aquí no se redondea a la marca más cercana: el resultado se cambia por 0. Lo que se pierde es la distancia hasta el exacto.'
          : `Se redondea ${NOMBRES_DE_MODO[estado.modo]}. Lo que se pierde en esta cuenta es la distancia hasta el exacto.`,
        error === null ? {} : { cifras: [cifra(f, 'Se ha movido', enSeco(error))] },
      );
    }
    default:
      return null;
  }
}

/* Los avisos, el censo y el formato ---------------------------------------------------------------- */

const AVISOS: readonly (readonly [IdPieza, keyof Avisos, string, string, string])[] = [
  [
    'avisos/invalida',
    'invalida',
    'Operación inválida',
    'invalid',
    'Se ha pedido una cuenta sin respuesta, como 0/0, y ha salido `NaN`.',
  ],
  [
    'avisos/entre-cero',
    'entreCero',
    'División entre cero',
    'divide by zero',
    'Un número distinto de cero se ha dividido entre cero y ha salido un infinito exacto.',
  ],
  [
    'avisos/desborda',
    'desborda',
    'Desborda por arriba',
    'overflow',
    'Un resultado ha pasado del mayor número del formato.',
  ],
  [
    'avisos/se-queda-corto',
    'seQuedaCorto',
    'Se queda corto',
    'underflow',
    'Un resultado, ya redondeado, estaba más cerca del cero que el menor número normal y, además, no era exacto.',
  ],
  [
    'avisos/inexacta',
    'inexacta',
    'Inexacta',
    'inexact',
    'Algún resultado se ha tenido que redondear. Es lo normal en casi todas las cuentas.',
  ],
];

/** Con los subnormales apagados, dos avisos se encienden también al cambiar un resultado por 0. */
const SIN_SUBNORMALES: Partial<Readonly<Record<keyof Avisos, string>>> = {
  seQuedaCorto:
    'Un resultado, ya redondeado, estaba más cerca del cero que el menor número normal. Como los subnormales están apagados, se ha cambiado por 0.',
  inexacta:
    'Algún resultado se ha tenido que redondear o, por ser demasiado pequeño, se ha cambiado por 0. Lo primero es lo normal en casi todas las cuentas.',
};

function avisos({ avisos: suyos }: EstadoDeFlotante): PiezaViva {
  const encendidos = AVISOS.filter(([, cual]) => suyos[cual]).map(([, , nombre]) => nombre.toLowerCase());
  return pieza(
    'avisos',
    null,
    'Avisos',
    encendidos.length === 0 ? 'ninguno' : encendidos.join(', '),
    'El procesador apunta aquí lo que ha pasado y sigue. Se quedan encendidos hasta que el programa los apaga. En C se leen con `fetestexcept`.',
    { partes: AVISOS.map(([id]) => id), categoria: 'norma' },
  );
}

const ZONAS_CON_NOMBRE: Readonly<Record<Zona, readonly [string, string]>> = {
  cero: ['Cero', 'Todos los bits a 0. El otro cero, −0, está entre los negativos.'],
  'entre-cero-y-uno': ['Entre 0 y 1', 'Todas las ventanas de exponente negativo, y los subnormales.'],
  'de-uno-a-dos': [
    'Desde 1 hasta 2',
    'Una sola ventana. En cada una hay los mismos números: tantos como fracciones distintas.',
  ],
  'desde-dos': ['Desde 2', 'Hasta el mayor número, cada vez más separados.'],
  infinito: ['Infinito', 'Un solo patrón: el exponente a unos y la fracción a cero.'],
  nan: ['`NaN`', 'Los demás patrones con el exponente a unos. Ninguno es un número.'],
  negativos: ['Con el signo a 1', 'Los mismos otra vez, con el signo cambiado.'],
};

function censo(estado: EstadoDeFlotante, hasta: bigint): PiezaViva {
  const f = formatoDe(estado);
  return pieza(
    'censo',
    null,
    'Recuento',
    `${decimal(hasta + 1n)} de ${decimal(1n << BigInt(f.anchura))} patrones vistos`,
    'Cuántos patrones han caído en cada zona de la regla.',
    { partes: ZONAS.map((zona): IdPieza => `censo/${zona}`) },
  );
}

function zonaDelCenso(estado: EstadoDeFlotante, hasta: bigint, id: IdPieza): PiezaViva | null {
  const zona = ZONAS.find((una) => id === `censo/${una}`);
  if (zona === undefined) return null;
  const [nombre, explicacion] = ZONAS_CON_NOMBRE[zona];
  return pieza(id, 'censo', nombre, String(censoHasta(formatoDe(estado), hasta)[zona]), explicacion);
}

function formato(estado: EstadoDeFlotante): PiezaViva {
  const f = formatoDe(estado);
  const [mayor, menor] = [valorDe(f, f.mayor), valorDe(f, 1n)];
  return pieza(
    'formato',
    null,
    'Formato',
    `${NOMBRES_DE_TIPO[estado.formato]}, ${f.anchura} bits`,
    `1 bit de signo, ${f.bitsExponente} de exponente y ${f.bitsFraccion} de fracción. Con el 1 que no se guarda, ${f.precision} cifras binarias. Se redondea ${NOMBRES_DE_MODO[estado.modo]}${estado.subnormales ? '' : ', con los subnormales apagados'}.`,
    {
      cifras: [
        ...(mayor === null ? [] : [cifra(f, 'Mayor número', enSeco(mayor))]),
        cifra(f, 'Menor normal', enSeco(porPotenciaDeDos(1n, f.eMin))),
        ...(menor === null ? [] : [cifra(f, 'Menor subnormal', enSeco(menor))]),
        cifra(f, 'Del 1 al siguiente', enSeco(porPotenciaDeDos(1n, -f.bitsFraccion))),
      ],
      termino: 'coma-flotante',
    },
  );
}

/* Todas ------------------------------------------------------------------------------------------- */

export function examinar(estado: EstadoDeFlotante, id: IdPieza): PiezaViva | null {
  if (id.startsWith('var-')) return examinarVariable(estado, id);
  if (id === 'programa') return programa(estado);
  if (id.startsWith('programa/')) return examinarLinea(estado, id);
  if (id === 'formato') return formato(estado);
  const hasta = recorrido(estado);
  if (hasta !== null && id === 'censo') return censo(estado, hasta);
  if (hasta !== null && id.startsWith('censo/')) return zonaDelCenso(estado, hasta, id);
  if (!hayCuentas(estado)) return null;
  if (id === 'regla') return laRegla(estado);
  if (id.startsWith('regla/')) return enLaRegla(estado, id);
  if (id === 'avisos') return avisos(estado);
  const aviso = AVISOS.find(([suyo]) => suyo === id);
  if (aviso !== undefined) {
    const [, cual, nombre, ingles, conSubnormales] = aviso;
    const explicacion = estado.subnormales ? conSubnormales : (SIN_SUBNORMALES[cual] ?? conSubnormales);
    return pieza(id, 'avisos', nombre, estado.avisos[cual] ? 'encendido' : 'apagado', explicacion, {
      ingles,
    });
  }
  return estado.porDentro ? examinarCamino(mirarCuenta(estado), id) : null;
}

function examinarCamino(mirada: CuentaMirada | null, id: IdPieza): PiezaViva | null {
  switch (id) {
    case 'camino':
      return camino(mirada);
    case 'camino/a':
      return operandoDelCamino(mirada, 'a');
    case 'camino/b':
      return operandoDelCamino(mirada, 'b');
    case 'camino/exponente':
      return exponenteDelCamino(hechasDe(mirada));
    case 'camino/registro':
      return registroDelCamino(mirada);
    default: {
      const cual = BITS_DE_MAS_EN_ORDEN.find((uno) => id === `camino/registro/${uno}`);
      return cual === undefined ? null : bitDeMas(hechasDe(mirada), cual);
    }
  }
}
