import { haCambiado } from '../../laboratorios/nucleo/motor.ts';
import type { PiezaViva } from '../../laboratorios/nucleo/motor.ts';
import { nombreDeRegistro, registro64 } from '../ins-decodificador/x86-nombres.ts';
import type { Maquina } from './maquina.ts';
import { valorDe } from './maquina.ts';
import { comoDireccion, deHex } from './numeros.ts';
import { idDeLinea, lineaEn } from './programa.ts';
import type { Programa } from './programa.ts';
import { CUATRO, legible } from './relato.ts';

/** Las piezas que tienen todas las máquinas de este capítulo y del siguiente. */

export interface Vista {
  readonly maquina: Maquina;
  readonly programa: Programa;
  /** Los registros que se enseñan. */
  readonly enJuego: readonly number[];
}

const PAPELES: Readonly<Record<string, string>> = {
  rax: 'Aquí se deja el resultado de una función. Al pedir algo al sistema, lleva el número de lo que se pide.',
  rcx: 'Un registro corriente. Lleva el cuarto argumento de una función.',
  rdx: 'Un registro corriente. Lleva el tercer argumento de una función.',
  rsp: 'Guarda la dirección de lo último que se ha metido en la pila.',
  rbp: 'Suele señalar un sitio fijo del trozo de pila de la función en marcha.',
  rsi: 'Lleva el segundo argumento de una función.',
  rdi: 'Lleva el primer argumento de una función.',
  r8: 'Lleva el quinto argumento de una función.',
  r9: 'Lleva el sexto argumento de una función.',
};
const CORRIENTE = 'Un registro corriente.';
/** Los que una función tiene que devolver como los encontró. Los demás los puede cambiar. */
export const SE_DEVUELVEN: ReadonlySet<string> = new Set(['rbx', 'rbp', 'r12', 'r13', 'r14', 'r15']);
const delRegistro = (nombre: string): string =>
  `${PAPELES[nombre] ?? CORRIENTE}${SE_DEVUELVEN.has(nombre) ? ' Una función tiene que devolverlo como lo encontró.' : ''}`;

const DE_BANDERA: Readonly<Record<(typeof CUATRO)[number][0], readonly [string, string]>> = {
  zf: ['cero', 'Vale 1 si la última cuenta ha dado cero.'],
  sf: [
    'signo',
    'Vale 1 si el bit de más peso del último resultado es 1, o sea, si leído con signo es negativo.',
  ],
  cf: [
    'acarreo',
    'Vale 1 si la última cuenta se ha salido, leída sin signo: una suma que no cabe o una resta que daría menos que cero.',
  ],
  of: ['desbordamiento', 'Vale 1 si la última cuenta se ha salido, leída con signo.'],
};

const mitades = (
  valor: bigint,
  numero: number,
): readonly { readonly nombre: string; readonly valor: string }[] =>
  ([4, 2, 1] as const).map((ancho) => ({
    nombre: nombreDeRegistro({ numero, ancho, segundoByte: false }),
    valor: comoDireccion(BigInt.asUintN(8 * ancho, valor)),
  }));

function deRegistro({ maquina, enJuego }: Vista, nombre: string): PiezaViva | null {
  const numero = enJuego.find((uno) => registro64(uno) === nombre);
  if (numero === undefined) return null;
  const valor = valorDe(maquina, numero);
  return {
    id: nombre,
    padre: 'registros',
    nombre: `\`${nombre}\``,
    valor: legible(valor),
    explicacion: delRegistro(nombre),
    cifras: [
      { nombre, valor: comoDireccion(valor), categoria: 'norma' },
      ...mitades(valor, numero).map((mitad) => ({ ...mitad, categoria: 'norma' as const })),
    ],
    termino: 'registro',
    partes: [],
    relaciones: [],
  };
}

function deBandera({ banderas }: Maquina, id: string): PiezaViva | null {
  const cual = CUATRO.find(([una]) => una === id);
  if (cual === undefined) return null;
  const [clave, siglas] = cual;
  const [nombre, explicacion] = DE_BANDERA[clave];
  return {
    id,
    padre: 'banderas',
    nombre: `${siglas}, ${nombre}`,
    valor: banderas[clave] ? '1' : '0',
    explicacion,
    termino: 'bandera',
    partes: [],
    relaciones: [],
  };
}

function deLinea({ programa }: Vista, id: string): PiezaViva | null {
  const linea = programa.lineas.find((una) => idDeLinea(una) === id);
  if (linea === undefined) return null;
  const { numero, texto, direccion, bytes } = linea;
  return {
    id,
    padre: 'programa',
    nombre: `Línea ${numero}`,
    valor: `\`${texto}\``,
    explicacion: linea.explicacion,
    cifras: [
      { nombre: 'Dirección', valor: comoDireccion(direccion), categoria: 'ilustracion' },
      {
        nombre: 'Bytes',
        valor: bytes.map((byte) => byte.toString(16).padStart(2, '0')).join(' '),
        categoria: 'norma',
      },
    ],
    termino: 'instruccion',
    partes: [],
    relaciones: [],
  };
}

function delContador({ maquina, programa }: Vista): PiezaViva {
  const pc = deHex(maquina.pc);
  const linea = lineaEn(programa, pc);
  const parada = maquina.final !== null;
  return {
    id: 'contador',
    padre: null,
    nombre: '`rip`, el contador de programa',
    valor: parada ? `${comoDireccion(pc)}, parado` : comoDireccion(pc),
    explicacion: parada
      ? 'El programa se ha acabado y ya no se busca ninguna instrucción.'
      : linea === null
        ? 'En la dirección que guarda no hay ninguna instrucción de este programa.'
        : `Guarda la dirección de la instrucción que toca, \`${linea.texto}\`.`,
    termino: 'contador-de-programa',
    partes: [],
    relaciones:
      linea === null
        ? []
        : [{ tipo: 'apunta', hacia: idDeLinea(linea), explicacion: 'Es la siguiente que se va a ejecutar.' }],
  };
}

export const PRIMERAS = ['contador', 'registros', 'banderas', 'programa'] as const;

/** Las piezas comunes. `null` si no es ninguna de ellas. */
export function examinarComun(vista: Vista, id: string): PiezaViva | null {
  const { maquina, programa, enJuego } = vista;
  switch (id) {
    case 'contador':
      return delContador(vista);
    case 'registros':
      return {
        id,
        padre: null,
        nombre: 'Los registros',
        valor: `${enJuego.length} de 16`,
        explicacion: 'Cada uno guarda 64 bits. Aquí se ven los que usa el programa.',
        termino: 'registro',
        partes: enJuego.map(registro64),
        relaciones: [],
      };
    case 'banderas':
      return {
        id,
        padre: null,
        nombre: 'Las banderas',
        valor: 'cuatro bits',
        explicacion: 'Lo que ha quedado anotado de la última cuenta. Los saltos condicionales las miran.',
        termino: 'bandera',
        partes: CUATRO.map(([una]) => una),
        relaciones: [],
      };
    case 'programa':
      return {
        id,
        padre: null,
        nombre: 'El programa',
        valor: `${programa.lineas.length} líneas`,
        explicacion: 'Las instrucciones, en la memoria, una detrás de otra.',
        partes: programa.lineas.map(idDeLinea),
        relaciones: [],
      };
    default:
      return deRegistro(vista, id) ?? deBandera(maquina, id) ?? deLinea(vista, id);
  }
}

/** Todas las piezas de un estado, de la primera a la última de cada rama. */
function recorrer(
  primeras: readonly string[],
  examinar: (id: string) => PiezaViva | null,
  sinCambios: (id: string) => boolean,
): ReadonlyMap<string, PiezaViva> {
  const vistas = new Map<string, PiezaViva>();
  const pendientes = [...primeras];
  for (let id = pendientes.shift(); id !== undefined; id = pendientes.shift()) {
    const pieza = examinar(id);
    if (pieza === null) continue;
    vistas.set(id, pieza);
    if (!sinCambios(id)) pendientes.push(...pieza.partes);
  }
  return vistas;
}

/**
 * Las piezas que no están igual en dos estados, para nombrarlas al contar un paso. `sinCambios` dice de
 * cuáles se sabe ya que sus partes son las mismas, para no mirarlas una a una.
 */
export function piezasDistintas<Estado>(
  antes: Estado,
  ahora: Estado,
  piezas: (estado: Estado) => readonly string[],
  examinar: (estado: Estado, id: string) => PiezaViva | null,
  sinCambios: (antes: Estado, ahora: Estado, id: string) => boolean = () => false,
): readonly string[] {
  const iguales = (id: string): boolean => sinCambios(antes, ahora, id);
  const deAntes = recorrer(piezas(antes), (id) => examinar(antes, id), iguales);
  const deAhora = recorrer(piezas(ahora), (id) => examinar(ahora, id), iguales);
  // Una pieza que entra en la página o sale de ella no ha cambiado por eso.
  return [...new Set([...deAhora.keys(), ...deAntes.keys()])].filter((id) =>
    haCambiado(deAntes.get(id) ?? examinar(antes, id), deAhora.get(id) ?? examinar(ahora, id)),
  );
}
