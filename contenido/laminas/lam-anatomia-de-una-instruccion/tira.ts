/**
 * Una instrucción, con cada bit convertido en un taco.
 *
 * Qué bits son de cada campo no lo dice esta lámina: lo dice el decodificador, que está comprobado contra LLVM. Un 1
 * es un taco alto y con luz, y un 0, uno bajo. El material de la peana dice para qué sirve el campo, y es el mismo en
 * las tres: cobre para los registros, oro para los números, aluminio para lo que dice cómo leer el resto, y tungsteno
 * para la operación.
 */
import { conSigno } from '#dominio/instrumentos/ins-decodificador/bits.ts';
import { registro as deRiscv } from '#dominio/instrumentos/ins-decodificador/riscv-escribir.ts';
import type { Campo, Isa, Leida } from '#dominio/instrumentos/ins-decodificador/tipos.ts';
import { registro64 } from '#dominio/instrumentos/ins-decodificador/x86-nombres.ts';
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import type { Material, Solido } from '#dominio/montaje/montaje.ts';
import type { Estado } from './casos.ts';
import { escrito, leida } from './que-hace.ts';

/* ---- Medidas ---- */

/** Lo que hay de una casilla a la siguiente, y lo que se añade cada ocho. */
export const CASILLA = 0.9;
const HUECO_DE_BYTE = 0.55;
const deFila = (cuantas: number): number => cuantas * CASILLA + (cuantas / 8 - 1) * HUECO_DE_BYTE;
/** El centro de una de las casillas de una fila, que van de ocho en ocho. */
export const xDeCasilla = (lugar: number, cuantas = 32): number =>
  (lugar + 0.5) * CASILLA + Math.floor(lugar / 8) * HUECO_DE_BYTE - deFila(cuantas) / 2;
/** Lo que ocupan cuatro bytes puestos en fila, con su margen. Lo mismo miden los registros y la memoria. */
export const ANCHO = deFila(32) + 0.9;
export const BANDEJA = 0.14;
/** Lo que se levanta del cartón lo que está señalado: un campo o unos bytes de la memoria. */
export const PEANA = 0.24;

/**
 * Los bits. Su papel va aclarado: al despiezar, la sombra del campo de al lado cae en el primero, y con el papel tal
 * cual el motor escribe en blanco el trozo de cifra que queda a oscuras.
 */
export const TACO = { ancho: 0.82, fondo: 1.4, uno: 0.52, cero: 0.2, claro: 0.25, letra: 1.3 } as const;
/** Lo que se lee de una fila entera desde un teléfono: su nombre, su instrucción y sus bytes. */
const ROTULO = 1.6;
const LETRERO = 0.8;
/** Lo que se levanta un campo cuando se habla de él. */
const SE_ALZA = 0.22;
/** Cada campo se levanta entero. Los de al lado suben a alturas distintas, para que se vea dónde acaba cada uno. */
const ALTURAS = [1.4, 2.2] as const;
/**
 * Los bytes que siguen a los cuatro primeros van sin abrir en bits. El número que dicen entre todos se escribe más
 * grande que los otros: con los cuatro delante, en un teléfono la mesa se ve desde más lejos.
 */
const DE_MAS = { ancho: 2, paso: 2.15, desde: ANCHO / 2 + 1.2, letrero: 1.04, sobresale: 0.15 } as const;

/** De atrás adelante: lo que dice, sus bytes, sus bits y el nombre de cada campo. */
const Z = { dice: -2.8, byte: -1.15, bits: 0.8, letrero: 2.02 } as const;
const BORDES = { detras: -3.65, delante: 2.75 } as const;
const DE_UNA_A_OTRA = 6.65;

interface Fila {
  readonly isa: Isa;
  readonly pieza: 'x86' | 'aarch64' | 'riscv';
  readonly rotulo: string;
  /** Su puesto cuando están las tres, de atrás adelante. Una sola se pone en medio. */
  readonly z: number;
  /** En x86-64 los bytes se escriben en el orden de la memoria. En las otras dos, como un solo número. */
  readonly porBytes: boolean;
}
export const FILAS: Readonly<Record<Isa, Fila>> = {
  'x86-64': { isa: 'x86-64', pieza: 'x86', rotulo: 'x86-64', z: -DE_UNA_A_OTRA, porBytes: true },
  aarch64: { isa: 'aarch64', pieza: 'aarch64', rotulo: 'AArch64', z: 0, porBytes: false },
  riscv64: {
    isa: 'riscv64',
    pieza: 'riscv',
    rotulo: 'RISC-V',
    z: DE_UNA_A_OTRA,
    porBytes: false,
  },
};

const zDe = (isa: Isa, { filas }: Estado): number => (filas.length === 1 ? 0 : FILAS[isa].z);
/** De dónde a dónde llegan las instrucciones que hay en la mesa. */
export function loQueOcupan(estado: Estado): { readonly detras: number; readonly delante: number } {
  const suyas = estado.filas.map((isa) => zDe(isa, estado));
  return { detras: Math.min(...suyas) + BORDES.detras, delante: Math.max(...suyas) + BORDES.delante };
}

/* ---- Qué es cada campo ---- */

/** Una instrucción en la mesa: sus bytes, lo que dicen y desde cuál se ha empezado a leer. */
interface Puesta {
  readonly fila: Fila;
  readonly z: number;
  readonly bytes: readonly number[];
  readonly salta: number;
  readonly lectura: Leida;
  readonly dice: string;
}
function puesta(isa: Isa, estado: Estado): Puesta {
  const { bytes, corre, salta: cuantos, aMedias } = estado;
  const fila = FILAS[isa];
  const salta = isa === corre ? cuantos : 0;
  const lectura = leida(isa, bytes[isa].slice(salta));
  return {
    fila,
    z: zDe(isa, estado),
    bytes: bytes[isa],
    salta,
    lectura,
    dice: (isa === corre ? aMedias?.dice : undefined) ?? lectura.texto,
  };
}

const bitsDe = (campos: readonly Campo[], cual: string): string =>
  campos.find(({ id }) => id === cual)?.bits ?? '';
const enNumero = (bits: string): number => Number.parseInt(bits, 2);

/** El registro que nombra un campo, si nombra alguno. Los bits de REX cuentan como el cuarto. */
function registroDe(isa: Isa, { id, bits }: Campo, { campos, largo }: Leida): string | null {
  switch (isa) {
    case 'x86-64': {
      const cuarto = { reg: 'r', indice: 'x', base: 'b', rm: 'b' }[id];
      if (cuarto === undefined) return null;
      const numero = enNumero(`${bitsDe(campos, cuarto) || '0'}${bits}`);
      // El 4 no puede ser el índice: quiere decir que no hay ninguno.
      if (id === 'indice' && numero === 4) return null;
      const mod = bitsDe(campos, 'mod');
      const avisaDeOtraCosa =
        id === 'rm' && mod !== '11' && (bits === '100' || (mod === '00' && bits === '101'));
      return avisaDeOtraCosa ? null : registro64(numero);
    }
    case 'aarch64':
      return id === 'rn' || id === 'rd' ? `x${enNumero(bits)}` : null;
    case 'riscv64':
      return ['rs1', 'rs2', 'rd'].includes(id) ? deRiscv(enNumero(bits) + (largo === 2 ? 8 : 0)) : null;
  }
}

/** Los registros que se nombran en la instrucción de la que se habla. */
export const nombrados = (estado: Estado): readonly string[] => {
  const { lectura } = puesta(estado.corre, estado);
  return lectura.campos.flatMap((campo) => registroDe(estado.corre, campo, lectura) ?? []);
};

/** El número que lleva dentro un campo, tal como se usa. */
function numeroDe(isa: Isa, { id, bits }: Campo, { texto }: Leida): string | null {
  switch (id) {
    case 'w':
      return bits === '1' ? '64' : '32';
    case 'escala':
      return `× ${2 ** enNumero(bits)}`;
    case 'indice':
      return 'ninguno';
    case 'tamano':
      return String(2 ** enNumero(bits));
    case 'desplazamiento':
      return escrito(conSigno(enNumero(bits), bits.length));
    case 'inmediato': {
      // En la corta de RISC-V está repartido, y en su texto ya viene junto.
      const junto = /(?<suma>-?\d+)\(/u.exec(texto)?.groups?.['suma'];
      return escrito(isa === 'riscv64' ? Number(junto ?? 0) : conSigno(enNumero(bits), bits.length));
    }
    default:
      return null;
  }
}

const DE_BYTE = ['rex', 'codigo', 'modrm', 'sib'] as const;
/** De qué pieza de la lámina es cada campo del decodificador, cuando no se llaman igual. */
const PIEZAS: Readonly<Record<Isa, Readonly<Record<string, string>>>> = {
  'x86-64': { rex: 'marca', desplazamiento: 'mod' },
  aarch64: {
    tamano: 'a-tamano',
    codigo: 'a-codigo',
    opc: 'a-opc',
    'codigo-2': 'a-codigo',
    inmediato: 'a-inmediato',
    modo: 'a-modo',
    rn: 'a-rn',
    rd: 'a-rd',
  },
  riscv64: {
    funct3: 'r-funct3',
    inmediato: 'r-inmediato',
    rs1: 'r-rs1',
    rs2: 'r-rd',
    rd: 'r-rd',
    opcode: 'r-opcode',
  },
};
const piezaDe = (isa: Isa, id: string): string => PIEZAS[isa][id] ?? id;

const MATERIALES: Readonly<Record<string, Material>> = {
  r: 'cobre',
  x: 'cobre',
  b: 'cobre',
  escala: 'oro',
  inmediato: 'oro',
  desplazamiento: 'oro',
  w: 'aluminio',
  mod: 'aluminio',
  rm: 'aluminio',
  indice: 'aluminio',
  tamano: 'aluminio',
  modo: 'aluminio',
  rex: 'tungsteno',
  codigo: 'tungsteno',
  'codigo-2': 'tungsteno',
  opc: 'tungsteno',
  funct3: 'tungsteno',
  opcode: 'tungsteno',
};
function materialDe(isa: Isa, campo: Campo, lectura: Leida): Material {
  const suyo = registroDe(isa, campo, lectura) === null ? MATERIALES[campo.id] : 'cobre';
  if (suyo === undefined) throw new Error(`${isa} no tiene material para el campo «${campo.id}»`);
  return suyo;
}

/**
 * De qué pieza es cada bit de la de x86-64, contado desde el primer byte. Se saca de la lectura buena: quien empieza un
 * byte tarde lee otros campos, pero los bits son los mismos.
 */
function piezasPorSitio({ fila, bytes }: Puesta): ReadonlyMap<number, string> {
  const { campos } = leida(fila.isa, bytes);
  return new Map(
    campos.flatMap(({ id, tramos }) =>
      tramos.flatMap(({ alto, bajo }) =>
        Array.from({ length: alto - bajo + 1 }, (_, i) => [bajo + i, piezaDe(fila.isa, id)] as const),
      ),
    ),
  );
}

/* ---- El dibujo ---- */

/** Dónde cae un bit, contado desde el de menos peso del primer byte. El más a la izquierda está en negativo. */
function xDelBit({ fila, bytes }: Puesta, bit: number): number {
  const byte = Math.floor(bit / 8);
  const delByte = 7 - (bit % 8);
  return fila.porBytes
    ? xDeCasilla(byte * 8 + delByte)
    : xDeCasilla((bytes.length - 1 - byte) * 8 + delByte, bytes.length * 8);
}
/** Los bits que se ven uno a uno. De la quinta casilla en adelante, los bytes van enteros. */
const ABIERTOS = 32;

function letrero(
  {
    id,
    pieza,
    en: [x, y, z],
    ancho,
    cuerpo = LETRERO,
  }: { id: string; pieza: string; en: Solido['en']; ancho: number; cuerpo?: number },
  texto: string | null,
  resto: Pick<Solido, 'aparte' | 'turno'>,
): readonly Solido[] {
  if (texto === null) return [];
  const suyo = Math.min(2.4, ancho - 0.06);
  // En papel: encima del cobre no se lee desde todos los lados.
  return [
    {
      id: `${id}-letrero`,
      pieza,
      forma: 'caja',
      en: [x, y, z],
      mide: [suyo, 0.06, cuerpo + 0.06],
      material: 'papel',
      ...resto,
      impresos: [
        {
          texto,
          en: [0, 0],
          cuerpo: Math.min(cuerpo, (suyo - 0.1) / anchoDeLetra(texto, 1)),
          letra: 'codigo',
        },
      ],
    },
  ];
}

function campos(puesto: Puesta, { mirados }: Estado): readonly Solido[] {
  const { fila, z, bytes, salta, lectura } = puesto;
  const sitios = piezasPorSitio(puesto);
  const seMira = (pieza: string): boolean => mirados === null || mirados.includes(pieza);
  const suelo = (pieza: string): number => BANDEJA + (mirados !== null && seMira(pieza) ? SE_ALZA : 0);
  const taco = (
    bit: number,
    pieza: string,
    encima: boolean,
    resto: Pick<Solido, 'aparte' | 'turno'>,
  ): Solido => {
    const vale = ((bytes[Math.floor(bit / 8)] ?? 0) >> (bit % 8)) & 1;
    const encendido = encima && seMira(pieza);
    return {
      id: `${fila.pieza}-bit-${bit}`,
      pieza,
      ...resto,
      forma: 'caja',
      en: [xDelBit(puesto, bit), encima ? suelo(pieza) + PEANA : BANDEJA, z + Z.bits],
      mide: [TACO.ancho, vale === 1 ? TACO.uno : TACO.cero, TACO.fondo],
      material: 'papel',
      tono: encendido ? TACO.claro : -0.35,
      luz: encendido ? vale : 0,
      impresos: [{ texto: String(vale), en: [0, 0], cuerpo: TACO.letra, letra: 'codigo' }],
    };
  };

  // De izquierda a derecha, según dónde esté su primer bit.
  const enOrden = lectura.campos
    .map((campo) => ({
      campo,
      tramos: campo.tramos.map(({ alto, bajo }) => ({ alto: alto + salta * 8, bajo: bajo + salta * 8 })),
    }))
    .toSorted(
      (uno, otro) => xDelBit(puesto, uno.tramos[0]?.alto ?? 0) - xDelBit(puesto, otro.tramos[0]?.alto ?? 0),
    );

  const deCampos = enOrden.flatMap(({ campo, tramos }, puestoEnFila): readonly Solido[] => {
    const resto = {
      aparte: [0, ALTURAS[puestoEnFila % 2] ?? 0, 0] as const,
      turno: puestoEnFila / Math.max(1, enOrden.length - 1),
    };
    const material = materialDe(fila.isa, campo, lectura);
    const dice = registroDe(fila.isa, campo, lectura) ?? numeroDe(fila.isa, campo, lectura);
    return tramos.flatMap(({ alto, bajo }, trozo): readonly Solido[] => {
      const id = `${fila.pieza}-${campo.id}-${trozo}`;
      if (bajo >= ABIERTOS) return bytesDeMas(puesto, id, bajo / 8, dice, suelo('mod'));
      const suyas = new Set(
        Array.from({ length: alto - bajo + 1 }, (_, i) => sitios.get(bajo + i) ?? fila.pieza),
      );
      const [primera = fila.pieza] = suyas;
      const pieza = suyas.size === 1 ? primera : (DE_BYTE[Math.floor(bajo / 8)] ?? fila.pieza);
      const [izquierda, derecha] = [xDelBit(puesto, alto), xDelBit(puesto, bajo)];
      const ancho = derecha - izquierda + TACO.ancho + 0.02;
      const centro = (izquierda + derecha) / 2;
      return [
        {
          id,
          pieza,
          ...resto,
          forma: 'caja',
          en: [centro, suelo(pieza), z + Z.bits + 0.5],
          mide: [ancho, PEANA, TACO.fondo + 1],
          material,
        },
        ...letrero(
          { id, pieza, en: [centro, suelo(pieza) + PEANA, z + Z.letrero], ancho },
          trozo > 0 ? null : dice,
          resto,
        ),
        ...Array.from({ length: alto - bajo + 1 }, (_, lugar) =>
          taco(alto - lugar, sitios.get(alto - lugar) ?? pieza, true, resto),
        ),
      ];
    });
  });
  // Lo que se ha dejado atrás quien empieza tarde sigue ahí, sin ser de ningún campo.
  const saltados = Array.from({ length: salta * 8 }, (_, bit) =>
    taco(bit, sitios.get(bit) ?? fila.pieza, false, {}),
  );
  return [...saltados, ...deCampos];
}

/** El desplazamiento que va detrás de los cuatro primeros bytes, con un taco por byte. */
function bytesDeMas(
  { fila, z, bytes }: Puesta,
  id: string,
  primero: number,
  dice: string | null,
  suelo: number,
): readonly Solido[] {
  const cuantos = bytes.length - primero;
  const x = (cual: number): number => DE_MAS.desde + (primero - 4 + cual) * DE_MAS.paso;
  const [centro, ancho] = [(x(0) + x(cuantos - 1)) / 2, (cuantos - 1) * DE_MAS.paso + DE_MAS.ancho + 0.1];
  const pieza = 'mod';
  return [
    {
      id,
      pieza,
      forma: 'caja',
      en: [centro, suelo, z + Z.bits + (1 + DE_MAS.sobresale) / 2],
      mide: [ancho, PEANA, TACO.fondo + 1 + DE_MAS.sobresale],
      material: 'oro',
    },
    ...letrero(
      {
        id,
        pieza,
        en: [centro, suelo + PEANA, z + Z.letrero + DE_MAS.sobresale / 2],
        ancho,
        cuerpo: DE_MAS.letrero,
      },
      dice,
      {},
    ),
    ...bytes.slice(primero).map((byte, cual): Solido => ({
      id: `${fila.pieza}-byte-${primero + cual}`,
      pieza,
      forma: 'caja',
      en: [x(cual), suelo + PEANA, z + Z.bits],
      mide: [DE_MAS.ancho, TACO.uno, TACO.fondo],
      material: 'papel',
      tono: TACO.claro,
      impresos: [{ texto: enHexadecimal(byte), en: [0, 0], cuerpo: TACO.letra, letra: 'codigo' }],
    })),
  ];
}
export const enHexadecimal = (byte: number): string => byte.toString(16).padStart(2, '0');

/** El cartón de una fila, con lo que dice al fondo y sus bytes en hexadecimal por detrás de sus ocho bits. */
function bandeja({ fila, z, bytes, dice, salta }: Puesta): readonly Solido[] {
  const [deTexto = 0, deNombre = 0] = [dice, fila.rotulo].map((texto) => anchoDeLetra(texto, ROTULO));
  const deMas = fila.porBytes ? Math.max(0, bytes.length - 4) : 0;
  const deBits = fila.porBytes ? ANCHO : deFila(bytes.length * 8) + 0.9;
  // La de dos bytes deja sitio para el texto más largo de las suyas, y así no cambia de tamaño de un paso a otro.
  const suyo = Math.max(deBits, 21.6);
  const crece =
    deMas === 0 ? 0 : DE_MAS.desde + (deMas - 1) * DE_MAS.paso + DE_MAS.ancho / 2 + 0.4 - ANCHO / 2;
  const [x, ancho] = [crece / 2, suyo + crece];
  // El nombre, donde acaba la fila de cuatro bytes. Un texto muy largo lo empuja un poco.
  const [desde, hasta] = [0.6 - ancho / 2, suyo - 0.4 - ancho / 2];
  const nombre = Math.max(hasta - deNombre, desde + deTexto + 0.6);
  const enZ = (BORDES.detras + BORDES.delante) / 2;
  return [
    {
      id: `bandeja-${fila.pieza}`,
      pieza: fila.pieza,
      forma: 'caja',
      en: [x, 0, z + enZ],
      mide: [ancho, BANDEJA, BORDES.delante - BORDES.detras],
      material: 'carton',
    },
    {
      // Una tira del mismo cartón. Va de punta a punta, y así, al acercarse a leerla, se ve la fila entera.
      id: `${fila.pieza}-dicho`,
      pieza: fila.pieza,
      forma: 'caja',
      en: [x, BANDEJA, z + Z.dice],
      mide: [ancho, 0.04, ROTULO],
      material: 'carton',
      aparte: [0, 2.1, -0.3],
      impresos: [
        { texto: dice, en: [desde + deTexto / 2, 0], cuerpo: ROTULO, letra: 'codigo' },
        { texto: fila.rotulo, en: [nombre + deNombre / 2, 0], cuerpo: ROTULO, tinta: 'acento' },
      ],
    },
    ...bytes.slice(0, ABIERTOS / 8).map((byte, cual): Solido => {
      const enSuSitio = fila.porBytes ? cual : bytes.length - 1 - cual;
      const primera = xDeCasilla(enSuSitio * 8, fila.porBytes ? ABIERTOS : bytes.length * 8);
      return {
        id: `${fila.pieza}-byte-${cual}`,
        pieza: fila.porBytes ? (DE_BYTE[cual] ?? fila.pieza) : fila.pieza,
        forma: 'caja',
        en: [primera + 3.5 * CASILLA, BANDEJA, z + Z.byte],
        mide: [8 * CASILLA - 0.1, 0.1, ROTULO],
        material: 'papel',
        tono: cual < salta ? -0.35 : 0,
        // Sube con el campo que más sube: si no, los bits lo tapan.
        aparte: [0, ALTURAS[1], -0.3],
        turno: 0,
        impresos: [
          { texto: enHexadecimal(byte), en: [0, 0], cuerpo: ROTULO, tinta: 'acento', letra: 'codigo' },
        ],
      };
    }),
  ];
}

export function tira(isa: Isa, estado: Estado): readonly Solido[] {
  const puesto = puesta(isa, estado);
  return [...bandeja(puesto), ...campos(puesto, estado)];
}
