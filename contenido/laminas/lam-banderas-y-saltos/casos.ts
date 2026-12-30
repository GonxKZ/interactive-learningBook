/** Hasta dónde ha llegado el programa en cada paso de cada recorrido, y con qué dos números. */
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { PROGRAMAS } from './programas.ts';
import type { NombreDePrograma } from './programas.ts';
import { BANDERAS, COLUMNAS } from './saltos.ts';
import type { Bandera, NombreDeSalto } from './saltos.ts';

export interface Estado {
  readonly programa: NombreDePrograma;
  /** El número del que se resta y el que se le resta. */
  readonly a: number;
  readonly b: number;
  /** Cuántas columnas de la resta están hechas, contando desde la derecha. */
  readonly columnas: number;
  /** `cmp` tira el resultado al acabar, y `sub` lo deja en el primer registro. */
  readonly resultado: 'a la vista' | 'perdido' | 'guardado';
  /** Las banderas de las que ya se ha hablado. Las demás no llevan número. */
  readonly sabidas: readonly Bandera[];
  /** Si `xorl` las ha cambiado después de la resta. */
  readonly trasXor: boolean;
  /** Los saltos que ya se han decidido. */
  readonly deciden: readonly (NombreDeSalto | 'blt')[];
  /** La dirección de la instrucción que toca. */
  readonly rip: number;
  /** Lo que hay en `eax`, donde va la respuesta. Con `null`, no se dibuja. */
  readonly eax: 0 | 'por poner' | null;
  /** En el papel está también el salto de RISC-V, para compararlos. */
  readonly conRiscv: boolean;
}

type Cambios = Partial<Omit<Estado, 'programa' | 'a' | 'b'>>;
const LAS_CUATRO = { columnas: COLUMNAS, sabidas: BANDERAS } as const;

/** Un programa con dos números. Cada momento es el anterior con algo más. */
function con(programa: NombreDePrograma, a: number, b: number) {
  const { renglones, compara, salta, siguiente, destino } = PROGRAMAS[programa];
  const estado = (cambios: Cambios): Estado => ({
    programa,
    a,
    b,
    columnas: 0,
    resultado: 'a la vista',
    sabidas: [],
    trasXor: false,
    deciden: [],
    rip: compara,
    eax: null,
    conRiscv: false,
    ...cambios,
  });
  const detrasDe = (direccion: number): number =>
    direccion +
    (renglones.find((uno) => uno.direccion === direccion && uno.bytes.length > 0)?.bytes.length ?? 0);
  return {
    estado,
    /** Antes de comparar. */
    empieza: estado({}),
    /** Con las columnas que se digan, y sabiendo de unas cuantas banderas. */
    resta: (columnas: number, ...sabidas: readonly Bandera[]) => estado({ columnas, sabidas }),
    /** `cmp` ha hecho lo suyo y toca el salto. */
    comparado: (cambios: Cambios = {}) => estado({ ...LAS_CUATRO, rip: salta, ...cambios }),
    /** El salto ha mirado sus banderas y `rip` ya es el que va a ser. */
    alDestino: (...deciden: Estado['deciden']) => estado({ ...LAS_CUATRO, deciden, rip: destino }),
    aLaSiguiente: (...deciden: Estado['deciden']) => estado({ ...LAS_CUATRO, deciden, rip: siguiente }),
    detrasDe,
  };
}

const MENOS_UNO = con('con-signo', -1, 1);
const DOSCIENTOS = con('sin-signo', -1, 1);
const EL_MENOR = con('con-signo', -128, 1);
const TRES_Y_CINCO = con('sin-signo', 3, 5);
const IGUALES = con('con-signo', 5, 5);
const LEJOS = con('con-signo', 100, -56);
const CON_MOV = con('con-mov', 5, 3);
const CON_XOR = con('con-xor', 5, 3);
const CINCO_Y_TRES = con('con-signo', 5, 3);
const CON_SUB = con('con-sub', 5, 3);
/** `test` nombra dos veces el mismo registro. */
const conCero = (cual: number) => con('con-cero', cual, cual);
const vuelta = (quedan: number) => con('cuenta-atras', quedan, 1);
const indice = (cual: number) => con('indice', cual, 4);
/** El primer byte de «é» en UTF-8, y la z. */
const [E_CON_TILDE, ZETA] = [0xc3, 122];
const LETRA = con('letra', E_CON_TILDE, ZETA);
const LETRA_EN_ARM = con('letra-en-arm', E_CON_TILDE, ZETA);
const riscv = (programa: 'riscv' | 'riscv-sin-signo', a: number, b: number) => con(programa, a, b);

/** Un estado por cada paso de cada recorrido de la lámina. */
export const PASOS = {
  'con-signo': [
    MENOS_UNO.empieza,
    MENOS_UNO.resta(COLUMNAS),
    MENOS_UNO.resta(COLUMNAS, 'sf'),
    MENOS_UNO.resta(COLUMNAS, ...BANDERAS),
    MENOS_UNO.comparado({ deciden: ['jg'] }),
    MENOS_UNO.aLaSiguiente('jg'),
  ],
  'sin-signo': [
    DOSCIENTOS.empieza,
    DOSCIENTOS.resta(COLUMNAS),
    DOSCIENTOS.resta(COLUMNAS, 'cf', 'zf'),
    DOSCIENTOS.comparado({ deciden: ['ja'] }),
    DOSCIENTOS.alDestino('ja'),
  ],
  desborde: [
    EL_MENOR.empieza,
    EL_MENOR.resta(COLUMNAS),
    EL_MENOR.resta(COLUMNAS, 'sf'),
    EL_MENOR.resta(COLUMNAS, ...BANDERAS),
    EL_MENOR.aLaSiguiente('jg'),
  ],
  prestado: [
    TRES_Y_CINCO.empieza,
    TRES_Y_CINCO.resta(2),
    TRES_Y_CINCO.resta(3),
    TRES_Y_CINCO.resta(COLUMNAS),
    TRES_Y_CINCO.resta(COLUMNAS, ...BANDERAS),
    TRES_Y_CINCO.aLaSiguiente('ja'),
  ],
  iguales: [
    IGUALES.resta(COLUMNAS),
    IGUALES.resta(COLUMNAS, ...BANDERAS),
    IGUALES.aLaSiguiente('jg', 'ja'),
    con('o-igual', 5, 5).alDestino('jge', 'jae'),
  ],
  'las-dos-arriba': [
    LEJOS.empieza,
    LEJOS.resta(COLUMNAS),
    LEJOS.resta(COLUMNAS, ...BANDERAS),
    LEJOS.alDestino('jg'),
    LEJOS.alDestino('jg', 'ja'),
  ],
  'solo-el-signo': [
    con('solo-el-signo', -1, 1).alDestino('js'),
    con('solo-el-signo', -128, 1).resta(COLUMNAS),
    con('solo-el-signo', -128, 1).aLaSiguiente('js'),
    con('menor', -128, 1).alDestino('jl'),
  ],
  'una-en-medio': [
    CON_MOV.comparado({ rip: CON_MOV.detrasDe(1000), eax: 'por poner' }),
    CON_MOV.comparado({ eax: 0 }),
    CON_MOV.estado({ ...CON_MOV.alDestino('jg'), eax: 0 }),
    CON_XOR.comparado({ eax: 0, trasXor: true }),
    CON_XOR.estado({ ...CON_XOR.aLaSiguiente('jg'), eax: 0, trasXor: true }),
  ],
  'con-sub': [
    CINCO_Y_TRES.resta(COLUMNAS, ...BANDERAS),
    CINCO_Y_TRES.comparado({ resultado: 'perdido' }),
    CON_SUB.comparado({ resultado: 'guardado' }),
    CON_SUB.estado({ ...CON_SUB.alDestino('jg'), resultado: 'guardado' }),
  ],
  'con-cero': [
    conCero(5).empieza,
    conCero(5).resta(COLUMNAS),
    conCero(5).alDestino('jg'),
    conCero(0).aLaSiguiente('jg'),
    conCero(-5).aLaSiguiente('jg'),
  ],
  'cuenta-atras': [
    vuelta(3).empieza,
    vuelta(3).estado({ ...vuelta(3).alDestino('jne'), resultado: 'guardado' }),
    vuelta(2).estado({ ...vuelta(2).alDestino('jne'), resultado: 'guardado' }),
    vuelta(1).estado({ ...vuelta(1).aLaSiguiente('jne'), resultado: 'guardado' }),
  ],
  indice: [
    indice(3).empieza,
    indice(3).aLaSiguiente('ja'),
    indice(7).alDestino('ja'),
    indice(-1).alDestino('jg', 'ja'),
  ],
  'el-char': [
    LETRA.empieza,
    LETRA.resta(COLUMNAS, ...BANDERAS),
    LETRA.aLaSiguiente('jg'),
    LETRA_EN_ARM.alDestino('b.hi'),
  ],
  'en-arm': [
    con('arm', 5, 3).resta(COLUMNAS, ...BANDERAS),
    con('arm', 5, 3).alDestino('b.hi'),
    con('arm', 3, 5).resta(COLUMNAS, ...BANDERAS),
    con('arm', 3, 5).aLaSiguiente('b.hi'),
  ],
  'sin-banderas': [
    riscv('riscv', 5, 3).empieza,
    riscv('riscv', 5, 3).alDestino('blt'),
    riscv('riscv', -1, 1).aLaSiguiente('blt'),
    riscv('riscv-sin-signo', -1, 1).alDestino('blt'),
  ],
} as const satisfies Readonly<Record<string, readonly Estado[]>>;

/** En el papel ya ha ocurrido todo, y con los mismos dos números cada salto contesta una cosa. */
export const REPOSO: Estado = {
  ...MENOS_UNO.aLaSiguiente('jg', 'ja', 'blt'),
  conRiscv: true,
};
export const estadoDelPaso = ((recorrido, paso) =>
  suPaso<Estado>(PASOS[suRecorrido(PASOS, recorrido)], paso)) satisfies EstadoDelPaso<Estado>;
