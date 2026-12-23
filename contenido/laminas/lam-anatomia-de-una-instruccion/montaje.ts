/**
 * Tres instrucciones, con cada bit convertido en un taco.
 *
 * Qué bits son de cada campo no lo dice esta lámina: lo dice el decodificador, que está comprobado contra LLVM. Un 1
 * es un taco alto y con luz, y un 0, uno bajo. El material dice para qué sirve el campo, y es el mismo en las tres:
 * cobre para los registros, oro para los números, aluminio para los modos y los tamaños, y tungsteno para la
 * operación. Al contar un recorrido, los campos de los que se habla se levantan un poco y los demás se apagan.
 */
import { decodificar } from '#dominio/instrumentos/ins-decodificador/decodificar.ts';
import { registro } from '#dominio/instrumentos/ins-decodificador/riscv-escribir.ts';
import type { Campo, Isa, Leida } from '#dominio/instrumentos/ins-decodificador/tipos.ts';
import { registro64 } from '#dominio/instrumentos/ins-decodificador/x86-nombres.ts';
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Material, Montaje, Solido } from '#dominio/montaje/montaje.ts';

export interface Estado {
  /** El primer byte de la instrucción de x86-64. */
  readonly rex: number;
  /** Las piezas de las que se está hablando. `null` si son todas. */
  readonly mirados: readonly string[] | null;
}

export const REPOSO: Estado = { rex: 0x48, mirados: null };

/** Los cuatro bits de REX que se pueden cambiar. Con cualquiera sigue siendo una instrucción de cuatro bytes. */
export const alternar = (estado: Estado, cual: 'w' | 'r' | 'x' | 'b'): Estado => ({
  ...estado,
  rex: estado.rex ^ { w: 8, r: 4, x: 2, b: 1 }[cual],
});

const mirando = (...mirados: readonly string[]): Estado => ({ ...REPOSO, mirados });
/** En qué orden se lee la de x86-64, con el cuarto bit de cada registro al lado de los otros tres. */
const LECTURA = [
  ['marca'],
  ['w'],
  ['codigo'],
  ['r', 'reg'],
  ['mod', 'rm'],
  ['b', 'base'],
  ['x', 'indice'],
  ['escala'],
] as const;
const DE_AARCH64 = ['a-tamano', 'a-codigo', 'a-opc', 'a-inmediato', 'a-modo', 'a-rn', 'a-rd'] as const;

/** Un estado por cada paso de cada recorrido de la lámina. */
export const PASOS = {
  // Lo ya leído se queda encendido.
  leer: LECTURA.map((_, paso) => mirando(...LECTURA.slice(0, paso + 1).flat())),
  quince: [mirando('base'), alternar(mirando('b'), 'b'), alternar(mirando('b', 'base'), 'b')],
  'mismo-papel': [mirando('b', 'base'), mirando('a-rn'), mirando('r-rs1')],
  'cuanto-mide': [
    mirando('r-opcode'),
    mirando(...DE_AARCH64),
    mirando('marca', 'w', 'r', 'x', 'b'),
    mirando('codigo'),
    mirando('mod', 'rm'),
  ],
} as const satisfies Readonly<Record<string, readonly Estado[]>>;
export const estadoDelPaso = ((recorrido, paso) =>
  suPaso<Estado>(PASOS[suRecorrido(PASOS, recorrido)], paso)) satisfies EstadoDelPaso<Estado>;

interface Papel {
  readonly pieza: string;
  readonly material: Material;
}
const de = (material: Material, pieza: string): Papel => ({ pieza, material });

/** Qué pieza de la lámina es cada campo del decodificador, y de qué está hecho. */
const PAPELES: Readonly<Record<Isa, Readonly<Record<string, Papel>>>> = {
  'x86-64': {
    rex: de('tungsteno', 'marca'),
    w: de('aluminio', 'w'),
    r: de('cobre', 'r'),
    x: de('cobre', 'x'),
    b: de('cobre', 'b'),
    codigo: de('tungsteno', 'codigo'),
    mod: de('aluminio', 'mod'),
    reg: de('cobre', 'reg'),
    rm: de('aluminio', 'rm'),
    escala: de('oro', 'escala'),
    indice: de('cobre', 'indice'),
    base: de('cobre', 'base'),
  },
  aarch64: {
    tamano: de('aluminio', 'a-tamano'),
    codigo: de('tungsteno', 'a-codigo'),
    opc: de('tungsteno', 'a-opc'),
    'codigo-2': de('tungsteno', 'a-codigo'),
    inmediato: de('oro', 'a-inmediato'),
    modo: de('aluminio', 'a-modo'),
    rn: de('cobre', 'a-rn'),
    rd: de('cobre', 'a-rd'),
  },
  riscv64: {
    funct3: de('tungsteno', 'r-funct3'),
    inmediato: de('oro', 'r-inmediato'),
    rs1: de('cobre', 'r-rs1'),
    rd: de('cobre', 'r-rd'),
    opcode: de('tungsteno', 'r-opcode'),
  },
};

const PASO = 1;
const HUECO_DE_BYTE = 0.7;
/**
 * Los bits. Su papel va aclarado: al despiezar, la sombra del campo de al lado cae en el primero, y con el papel tal
 * cual el motor escribe en blanco el trozo de cifra que queda a oscuras.
 */
const TACO = { ancho: 0.86, fondo: 1.2, uno: 0.62, cero: 0.24, claro: 0.25 } as const;
const PEANA = 0.24;
const BANDEJA = 0.14;
/** Lo que se lee de una fila entera desde un teléfono: su nombre, su instrucción y sus bytes. */
const ROTULO = 1.34;
/** Lo que se levanta un campo cuando se habla de él. */
const SE_ALZA = 0.25;

interface Fila {
  readonly isa: Isa;
  readonly pieza: 'x86' | 'aarch64' | 'riscv';
  readonly rotulo: string;
  readonly z: number;
  readonly bytes: (estado: Estado) => readonly number[];
  /** En x86-64 los bytes se escriben en el orden de la memoria. En las otras dos, como un solo número. */
  readonly porBytes: boolean;
}

export const FILAS: readonly Fila[] = [
  {
    isa: 'x86-64',
    pieza: 'x86',
    rotulo: 'x86-64',
    z: -8.6,
    bytes: ({ rex }) => [rex, 0x03, 0x04, 0xcf],
    porBytes: true,
  },
  {
    isa: 'aarch64',
    pieza: 'aarch64',
    rotulo: 'AArch64',
    z: 0,
    bytes: () => [0x09, 0x84, 0x40, 0xf8],
    porBytes: false,
  },
  {
    isa: 'riscv64',
    pieza: 'riscv',
    rotulo: 'RISC-V',
    z: 8.6,
    bytes: () => [0x14, 0x61],
    porBytes: false,
  },
];

/** Lo que dice el decodificador de una de las tres. */
export function leida({ isa, bytes }: Fila, estado: Estado): Leida {
  const lectura = decodificar(isa, bytes(estado), 0n);
  if (lectura.tipo !== 'instruccion') throw new Error(`${isa}: ${lectura.motivo}`);
  return lectura;
}

/** Dónde cae un bit, contado desde el de menos peso del primer byte. El más a la izquierda está en negativo. */
function xDelBit({ porBytes }: Fila, bit: number, largo: number): number {
  const byte = Math.floor(bit / 8);
  const lugar = (porBytes ? byte : largo - 1 - byte) * 8 + (7 - (bit % 8));
  const cuantos = largo * 8;
  const centro = ((cuantos - 1) * PASO + (largo - 1) * HUECO_DE_BYTE) / 2;
  return lugar * PASO + Math.floor(lugar / 8) * HUECO_DE_BYTE - centro;
}

/** Los registros que nombra, para poner su nombre en la peana. Los bits de REX cuentan como el cuarto. */
function nombreDelRegistro({ isa }: Fila, id: string, campos: readonly Campo[]): string | null {
  const bits = (cual: string): string => campos.find((uno) => uno.id === cual)?.bits ?? '';
  const numero = (texto: string): number => Number.parseInt(texto, 2);
  switch (isa) {
    case 'x86-64': {
      const cuarto = { reg: 'r', indice: 'x', base: 'b' }[id];
      return cuarto === undefined ? null : registro64(numero(bits(cuarto) + bits(id)));
    }
    case 'aarch64':
      return id === 'rn' || id === 'rd' ? `x${numero(bits(id))}` : null;
    case 'riscv64':
      return id === 'rs1' || id === 'rd' ? registro(numero(bits(id)) + 8) : null;
  }
}

/** Cada campo se levanta entero. Los de al lado suben a alturas distintas, para que se vea dónde acaba cada uno. */
const ALTURAS = [1.4, 2.2] as const;

function campos(fila: Fila, estado: Estado): readonly Solido[] {
  const lectura = leida(fila, estado);
  // De izquierda a derecha, según dónde esté su primer bit.
  const enOrden = lectura.campos.toSorted(
    (uno, otro) =>
      xDelBit(fila, uno.tramos[0].alto, lectura.largo) - xDelBit(fila, otro.tramos[0].alto, lectura.largo),
  );
  return enOrden.flatMap((campo, puesto): readonly Solido[] => {
    const papel = PAPELES[fila.isa][campo.id];
    if (papel === undefined) throw new Error(`${fila.isa} no tiene pieza para el campo «${campo.id}»`);
    const suyo = {
      pieza: papel.pieza,
      aparte: [0, ALTURAS[puesto % 2] ?? 0, 0] as const,
      turno: puesto / Math.max(1, enOrden.length - 1),
    };
    const nombre = nombreDelRegistro(fila, campo.id, enOrden);
    const seMira = estado.mirados === null || estado.mirados.includes(papel.pieza);
    const suelo = BANDEJA + (seMira && estado.mirados !== null ? SE_ALZA : 0);
    return campo.tramos.flatMap(({ alto, bajo }, trozo): readonly Solido[] => {
      const izquierda = xDelBit(fila, alto, lectura.largo);
      const derecha = xDelBit(fila, bajo, lectura.largo);
      const peana: Solido = {
        id: `${fila.pieza}-${campo.id}-${trozo}`,
        ...suyo,
        forma: 'caja',
        en: [(izquierda + derecha) / 2, suelo, fila.z + 0.5],
        mide: [derecha - izquierda + 0.94, PEANA, TACO.fondo + 1.2],
        material: papel.material,
      };
      // En papel: encima del cobre no se lee desde todos los lados.
      const letrero: readonly Solido[] =
        nombre === null || trozo > 0
          ? []
          : [
              {
                id: `${peana.id}-nombre`,
                ...suyo,
                forma: 'caja',
                en: [(izquierda + derecha) / 2, suelo + PEANA, fila.z + 1.22],
                mide: [2.1, 0.06, 0.8],
                material: 'papel',
                impresos: [{ texto: nombre, en: [0, 0], cuerpo: 0.62, letra: 'codigo' }],
              },
            ];
      const antes = campo.tramos.slice(0, trozo).reduce((suma, uno) => suma + uno.alto - uno.bajo + 1, 0);
      return [
        peana,
        ...letrero,
        ...Array.from({ length: alto - bajo + 1 }, (_, lugar): Solido => {
          const vale = campo.bits[antes + lugar] ?? '0';
          return {
            id: `${fila.pieza}-bit-${alto - lugar}`,
            ...suyo,
            forma: 'caja',
            en: [xDelBit(fila, alto - lugar, lectura.largo), suelo + PEANA, fila.z],
            mide: [TACO.ancho, vale === '1' ? TACO.uno : TACO.cero, TACO.fondo],
            material: 'papel',
            tono: seMira ? TACO.claro : -0.35,
            luz: seMira && vale === '1' ? 1 : 0,
            impresos: [{ texto: vale, en: [0, 0], cuerpo: 0.7, letra: 'codigo' }],
          };
        }),
      ];
    });
  });
}

/** Los bytes en hexadecimal, impresos en la bandeja por detrás de sus ocho bits. */
function bandeja(fila: Fila, estado: Estado): readonly Solido[] {
  const { largo, texto } = leida(fila, estado);
  const bytes = fila.bytes(estado);
  const ancho = largo * 8 * PASO + (largo - 1) * HUECO_DE_BYTE + 1;
  // En x86-64, cada byte tiene un oficio, así que también es una pieza.
  const DE_BYTE = ['rex', 'codigo', 'modrm', 'sib'] as const;
  return [
    {
      id: `bandeja-${fila.pieza}`,
      pieza: fila.pieza,
      forma: 'caja',
      en: [0, 0, fila.z + 0.25],
      mide: [ancho, BANDEJA, 7],
      material: 'carton',
      impresos: [
        { texto: fila.rotulo, en: [-ancho / 2 + 2.7, 2.75], cuerpo: ROTULO },
        { texto, en: [2.4, 2.75], cuerpo: ROTULO, letra: 'codigo' },
      ],
    },
    ...bytes.map((byte, cual): Solido => {
      const centro = (xDelBit(fila, cual * 8 + 7, largo) + xDelBit(fila, cual * 8, largo)) / 2;
      return {
        id: `${fila.pieza}-byte-${cual}`,
        pieza: fila.porBytes ? (DE_BYTE[cual] ?? fila.pieza) : fila.pieza,
        forma: 'caja',
        en: [centro, BANDEJA, fila.z - 1.99],
        mide: [7.8, 0.1, 1.7],
        material: 'papel',
        // Sube con el campo que más sube: si no, los bits lo tapan.
        aparte: [0, ALTURAS[1], -0.3],
        turno: 0,
        impresos: [
          {
            texto: byte.toString(16).padStart(2, '0'),
            // Hacia atrás, para que no le muerda el borde un bit levantado, ni su contorno.
            en: [0, -0.16],
            cuerpo: ROTULO,
            tinta: 'acento',
            letra: 'codigo',
          },
        ],
      };
    }),
  ];
}

/** Las tres instrucciones de `s += v[i]`, una encima de otra, con sus campos separados. */
export const montaje = (estado: Estado): Montaje => ({
  metros: 0.01,
  pose: { mira: [0.1, 0, 0.5], distancia: 68, grados: 0, altura: 62 },
  solidos: FILAS.flatMap((fila) => [...bandeja(fila, estado), ...campos(fila, estado)]),
});
