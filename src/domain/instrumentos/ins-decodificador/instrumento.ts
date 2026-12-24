/** `ins-decodificador`: unos bytes, tres reglamentos para leerlos y el sitio por el que se empieza. */
import type { IdPieza } from '../../compartido/identificadores.ts';
import { haCambiado, registrar } from '../../laboratorios/nucleo/motor.ts';
import type { Final, Mesa, Motor, PiezaViva, Transicion } from '../../laboratorios/nucleo/motor.ts';
import { decodificar } from './decodificar.ts';
import type { Campo, Isa } from './tipos.ts';

export interface Configuracion {
  readonly isa: Isa;
  /** En hexadecimal, de dos en dos cifras: «48 03 04 cf». */
  readonly bytes: string;
  /** Por qué byte se empieza a leer, contando desde 0. */
  readonly desde: number;
}

/** Los bytes que se han leído de una vez, y lo que ha salido de ellos. */
export interface Trozo {
  readonly lugar: number;
  readonly largo: number;
  /** `null` si esos bytes no son ninguna instrucción que se sepa leer. */
  readonly texto: string | null;
  readonly explicacion: string;
  readonly campos: readonly Campo[];
}

export interface Estado {
  readonly isa: Isa;
  readonly bytes: readonly number[];
  readonly desde: number;
  readonly trozos: readonly Trozo[];
}

export type Accion =
  | { readonly tipo: 'leer' }
  | { readonly tipo: 'empezar-en'; readonly lugar: number }
  | { readonly tipo: 'cambiar-isa'; readonly isa: Isa };

export type Suceso =
  | { readonly tipo: 'lee'; readonly trozo: Trozo; readonly piezas: readonly IdPieza[] }
  | { readonly tipo: 'vuelve-a-empezar'; readonly hecho: string; readonly piezas: readonly IdPieza[] }
  | { readonly tipo: 'no-procede'; readonly motivo: string };

const NOMBRES: Readonly<Record<Isa, string>> = { 'x86-64': 'x86-64', aarch64: 'AArch64', riscv64: 'RISC-V' };
const MAXIMO_DE_BYTES = 64;
/** La dirección en la que estaría el primer byte. Solo se nota en los saltos, que dicen a dónde van. */
const PRINCIPIO = 0x1000;

const enHexadecimal = (byte: number): string => byte.toString(16).padStart(2, '0');
const enBinario = (byte: number): string =>
  byte
    .toString(2)
    .padStart(8, '0')
    .replace(/^(.{4})/u, '$1 ');
const cuantosBytes = (cuantos: number): string => (cuantos === 1 ? '1 byte' : `${cuantos} bytes`);

function bytesDe(texto: string): readonly number[] {
  const limpio = texto.replaceAll(/\s+/gu, '');
  if (!/^(?:[\da-f]{2})+$/iu.test(limpio) || limpio.length > 2 * MAXIMO_DE_BYTES) {
    throw new RangeError(
      `Hacen falta de 1 a ${MAXIMO_DE_BYTES} bytes, con dos cifras hexadecimales cada uno`,
    );
  }
  return (limpio.match(/../gu) ?? []).map((par) => Number.parseInt(par, 16));
}

/** Cuánto hay que saltarse si no se entiende lo que hay: lo mínimo que puede medir una instrucción. */
function minimoDe(isa: Isa, primero: number): number {
  if (isa === 'x86-64') return 1;
  return isa === 'riscv64' && (primero & 3) !== 3 ? 2 : 4;
}

const siguienteLugar = ({ desde, trozos }: Estado): number => {
  const ultimo = trozos.at(-1);
  return ultimo === undefined ? desde : ultimo.lugar + ultimo.largo;
};
const quedanBytes = (estado: Estado): boolean => siguienteLugar(estado) < estado.bytes.length;

function leerTrozo({ isa, bytes }: Estado, lugar: number): Trozo {
  const lectura = decodificar(isa, bytes.slice(lugar), BigInt(PRINCIPIO + lugar));
  if (lectura.tipo === 'instruccion') {
    const { largo, texto, hace, campos } = lectura;
    return { lugar, largo, texto, explicacion: hace, campos };
  }
  const quedan = bytes.length - lugar;
  const largo = lectura.tipo === 'incompleta' ? quedan : Math.min(quedan, minimoDe(isa, bytes[lugar] ?? 0));
  return { lugar, largo, texto: null, explicacion: lectura.motivo, campos: [] };
}

export const idDeTrozo = ({ lugar }: Trozo): IdPieza => `trozo-${lugar}`;
const trozoCon = ({ trozos }: Estado, lugar: number): Trozo | null =>
  trozos.find((uno) => uno.lugar <= lugar && lugar < uno.lugar + uno.largo) ?? null;

const examinarReglamento = ({ isa }: Estado): PiezaViva => ({
  id: 'reglamento',
  padre: null,
  nombre: 'El reglamento',
  valor: NOMBRES[isa],
  explicacion: 'Decide cuánto mide cada instrucción y qué quiere decir cada uno de sus bits.',
  termino: 'isa',
  partes: [],
  relaciones: [],
});

const examinarBytes = ({ bytes, desde }: Estado): PiezaViva => ({
  id: 'bytes',
  padre: null,
  nombre: 'Los bytes',
  valor: cuantosBytes(bytes.length),
  explicacion:
    desde === 0
      ? 'Se leen desde el primero. Son los mismos se lean con el reglamento que se lean.'
      : `Se empieza a leer por el número ${desde + 1}. Los de antes se quedan sin leer.`,
  termino: 'codigo-maquina',
  partes: bytes.map((_, lugar) => `byte-${lugar}`),
  relaciones: [],
});

function examinarByte(estado: Estado, lugar: number): PiezaViva | null {
  const byte = estado.bytes[lugar];
  if (byte === undefined) return null;
  const suyo = trozoCon(estado, lugar);
  const primero = suyo?.lugar === lugar ? 'Aquí empieza' : 'Es parte de';
  return {
    id: `byte-${lugar}`,
    padre: 'bytes',
    nombre: `Byte ${lugar + 1}, \`${enHexadecimal(byte)}\``,
    valor: `\`${enBinario(byte)}\``,
    explicacion:
      suyo === null
        ? lugar < estado.desde
          ? 'Se ha quedado fuera, porque se empieza a leer más adelante.'
          : 'Todavía no se ha leído.'
        : suyo.texto === null
          ? 'Con este reglamento no se sabe leer.'
          : `${primero} \`${suyo.texto}\`.`,
    termino: 'byte',
    partes: [],
    relaciones:
      suyo === null || !trozosALaVista(estado).includes(suyo)
        ? []
        : [
            {
              tipo: 'alimenta',
              hacia: idDeTrozo(suyo),
              explicacion: 'Se ha leído con los demás de ese trozo.',
            },
          ],
  };
}

/** Un campo de varios bytes enteros, como un número que va dentro de la instrucción. */
export const esDeBytes = ({ bits }: Campo): boolean => bits.length > 8 && bits.length % 8 === 0;
/**
 * Los renglones que ocupan los campos de una instrucción. En RISC-V van todos en uno. En x86-64 cada byte tiene el suyo,
 * y un campo de varios bytes, uno para todos.
 */
export function renglonesDeCampos(isa: Isa, { largo, campos }: Trozo): number {
  if (campos.length === 0) return 0;
  if (isa === 'riscv64') return 1;
  if (isa === 'aarch64') return largo;
  return campos.filter(esDeBytes).reduce((suma, { bits }) => suma - bits.length / 8 + 1, largo);
}

/** Los renglones de lectura que caben en una página, si los bytes son pocos. */
const RENGLONES = 8;
/** Con más bytes que estos, solo se ve la lectura. */
const POCOS_BYTES = 16;
const seSeparan = ({ bytes }: Estado): boolean => bytes.length <= POCOS_BYTES;
/** En una página estrecha hay ocho bytes por fila, y a partir de la tercera cada una le quita sitio a la lectura. */
const BYTES_POR_FILA = 8;
const LOS_MENOS = 3;
const renglonesQueCaben = (estado: Estado): number =>
  seSeparan(estado)
    ? RENGLONES
    : Math.max(LOS_MENOS, RENGLONES - Math.ceil(estado.bytes.length / BYTES_POR_FILA));
/** Los de la última instrucción leída. En RISC-V, los de todas, que se leen en columna. */
export function camposALaVista(estado: Estado, trozo: Trozo): readonly Campo[] {
  const { isa, trozos } = estado;
  const toca = isa === 'riscv64' || trozo.lugar === trozos.at(-1)?.lugar;
  const cabe = seSeparan(estado) && renglonesDeCampos(isa, trozo) < RENGLONES;
  return toca && cabe ? trozo.campos : [];
}
/** Las últimas instrucciones leídas, tantas como quepan. */
export function trozosALaVista(estado: Estado): readonly Trozo[] {
  let quedan = renglonesQueCaben(estado);
  const desde = estado.trozos.findLastIndex((trozo) => {
    quedan -= 1 + (camposALaVista(estado, trozo).length === 0 ? 0 : renglonesDeCampos(estado.isa, trozo));
    return quedan < 0;
  });
  return estado.trozos.slice(desde + 1);
}

const cuantasInstrucciones = (cuantas: number): string =>
  cuantas === 1 ? '1 instrucción' : `${cuantas} instrucciones`;

const examinarLectura = (estado: Estado): PiezaViva => ({
  id: 'lectura',
  padre: null,
  nombre: 'Lo que se ha leído',
  valor: cuantasInstrucciones(estado.trozos.filter(({ texto }) => texto !== null).length),
  explicacion: quedanBytes(estado)
    ? `Lo siguiente empieza en el byte ${siguienteLugar(estado) + 1}.`
    : 'Ya no queda ningún byte por leer.',
  partes: trozosALaVista(estado).map(idDeTrozo),
  relaciones: [],
});

/** En qué bytes está algo. Va en su nombre: dos instrucciones pueden escribirse igual y tener los mismos campos. */
const enSuSitio = (nombre: string, primero: number, ultimo: number): string =>
  `${nombre}, ${primero === ultimo ? `byte ${primero + 1}` : `bytes ${primero + 1} a ${ultimo + 1}`}`;

const examinarTrozo = (estado: Estado, trozo: Trozo): PiezaViva => ({
  id: idDeTrozo(trozo),
  padre: 'lectura',
  nombre: enSuSitio(
    trozo.texto === null ? 'Sin leer' : `\`${trozo.texto}\``,
    trozo.lugar,
    trozo.lugar + trozo.largo - 1,
  ),
  valor: cuantosBytes(trozo.largo),
  explicacion: trozo.explicacion,
  termino: 'instruccion',
  partes: camposALaVista(estado, trozo).map(({ id }) => `${idDeTrozo(trozo)}/${id}`),
  relaciones: [],
});

const enTramos = ({ tramos }: Campo): string =>
  tramos.map(({ alto, bajo }) => (alto === bajo ? String(alto) : `${alto} a ${bajo}`)).join(' y ');

/** El primer byte en el que tiene algún bit y el último. */
function bytesDelCampo({ lugar }: Trozo, { tramos }: Campo): readonly [number, number] {
  const suyos = tramos.flatMap(({ alto, bajo }) => [Math.floor(bajo / 8), Math.floor(alto / 8)]);
  return [lugar + Math.min(...suyos), lugar + Math.max(...suyos)];
}

const examinarCampo = (trozo: Trozo, campo: Campo): PiezaViva => ({
  id: `${idDeTrozo(trozo)}/${campo.id}`,
  padre: idDeTrozo(trozo),
  nombre: enSuSitio(campo.nombre, ...bytesDelCampo(trozo, campo)),
  valor: `\`${campo.bits}\``,
  explicacion: campo.significa,
  cifras: [{ nombre: 'Bits', valor: enTramos(campo), categoria: 'norma' }],
  partes: [],
  relaciones: [],
});

function examinar(estado: Estado, id: IdPieza): PiezaViva | null {
  if (id === 'reglamento') return examinarReglamento(estado);
  if (id === 'bytes') return examinarBytes(estado);
  if (id === 'lectura') return examinarLectura(estado);
  const byte = /^byte-(\d+)$/u.exec(id)?.[1];
  if (byte !== undefined) return examinarByte(estado, Number(byte));
  const [suyo, deCampo, ...resto] = id.split('/');
  const trozo = estado.trozos.find((uno) => idDeTrozo(uno) === suyo);
  if (trozo === undefined || resto.length > 0) return null;
  if (deCampo === undefined) return examinarTrozo(estado, trozo);
  const campo = seSeparan(estado) ? trozo.campos.find((uno) => uno.id === deCampo) : undefined;
  return campo === undefined ? null : examinarCampo(trozo, campo);
}

/** Las piezas que se ven. Las instrucciones que ya no caben en la página siguen leídas, pero no se citan. */
const todas = (estado: Estado): readonly IdPieza[] => [
  'reglamento',
  'bytes',
  ...estado.bytes.map((_, lugar) => `byte-${lugar}`),
  'lectura',
  ...trozosALaVista(estado).flatMap((trozo) => [
    idDeTrozo(trozo),
    ...camposALaVista(estado, trozo).map(({ id }) => `${idDeTrozo(trozo)}/${id}`),
  ]),
];
const cambiadas = (antes: Estado, ahora: Estado): readonly IdPieza[] =>
  [...new Set([...todas(ahora), ...todas(antes)])].filter((id) =>
    haCambiado(examinar(antes, id), examinar(ahora, id)),
  );

const noProcede = (estado: Estado, motivo: string): Transicion<Estado, Suceso> => ({
  estado,
  sucesos: [{ tipo: 'no-procede', motivo }],
});

function leer(estado: Estado): Transicion<Estado, Suceso> {
  if (!quedanBytes(estado)) return noProcede(estado, 'Ya se han leído todos los bytes.');
  const trozo = leerTrozo(estado, siguienteLugar(estado));
  const nuevo = { ...estado, trozos: [...estado.trozos, trozo] };
  return { estado: nuevo, sucesos: [{ tipo: 'lee', trozo, piezas: cambiadas(estado, nuevo) }] };
}

function otraVez(estado: Estado, cambio: Partial<Estado>, hecho: string): Transicion<Estado, Suceso> {
  const nuevo = { ...estado, ...cambio, trozos: [] };
  return {
    estado: nuevo,
    sucesos: [{ tipo: 'vuelve-a-empezar', hecho, piezas: cambiadas(estado, nuevo) }],
  };
}

function reducir(estado: Estado, accion: Accion): Transicion<Estado, Suceso> {
  switch (accion.tipo) {
    case 'leer':
      return leer(estado);
    case 'empezar-en': {
      const { lugar } = accion;
      if (!Number.isInteger(lugar) || lugar < 0 || lugar >= estado.bytes.length) {
        return noProcede(estado, `Solo hay ${cuantosBytes(estado.bytes.length)}.`);
      }
      return lugar === estado.desde && estado.trozos.length === 0
        ? noProcede(estado, 'Ya se empieza por ahí.')
        : otraVez(estado, { desde: lugar }, `Se vuelve a empezar, ahora por el byte ${lugar + 1}.`);
    }
    case 'cambiar-isa':
      return accion.isa === estado.isa
        ? noProcede(estado, `Ya se lee como ${NOMBRES[accion.isa]}.`)
        : otraVez(estado, { isa: accion.isa }, `Los mismos bytes, leídos como ${NOMBRES[accion.isa]}.`);
  }
}

const motor: Motor<Configuracion, Estado, Accion, Suceso> = {
  id: 'ins-decodificador',
  iniciar: ({ isa, bytes: texto, desde }) => {
    const bytes = bytesDe(texto);
    if (!Number.isInteger(desde) || desde < 0 || desde >= bytes.length) {
      throw new RangeError(`No se puede empezar por el byte ${desde + 1}`);
    }
    return { isa, bytes, desde, trozos: [] };
  },
  reducir,
  siguiente: (estado) => (quedanBytes(estado) ? { tipo: 'leer' } : null),
  describir: (accion, estado) => {
    switch (accion.tipo) {
      case 'leer':
        return `Lee a partir del byte ${siguienteLugar(estado) + 1}`;
      case 'empezar-en':
        return `Empieza por el byte ${accion.lugar + 1}`;
      case 'cambiar-isa':
        return `Lee los bytes como ${NOMBRES[accion.isa]}`;
    }
  },
  narrar: (suceso) => {
    switch (suceso.tipo) {
      case 'no-procede':
        return { texto: suceso.motivo };
      case 'vuelve-a-empezar':
        return { texto: suceso.hecho, piezas: suceso.piezas };
      case 'lee': {
        const { texto, largo, explicacion } = suceso.trozo;
        return {
          texto:
            texto === null
              ? `Aquí no se sabe leer nada. ${explicacion}`
              : `${largo === 1 ? 'Un byte es' : `${largo} bytes son`} \`${texto}\`. ${explicacion}`,
          piezas: suceso.piezas,
        };
      }
    }
  },
  piezas: () => ['reglamento', 'bytes', 'lectura'],
  examinar,
  invariantes: [
    {
      nombre: 'cada trozo empieza donde acaba el anterior',
      seCumple: ({ desde, trozos }) =>
        trozos.every(({ lugar }, cual) => {
          const anterior = trozos[cual - 1];
          return lugar === (anterior === undefined ? desde : anterior.lugar + anterior.largo);
        }),
    },
    {
      nombre: 'los campos de una instrucción se reparten todos sus bits',
      seCumple: ({ trozos }) =>
        trozos.every(
          ({ texto, largo, campos }) =>
            texto === null || campos.reduce((suma, { bits }) => suma + bits.length, 0) === 8 * largo,
        ),
    },
  ],
};

const cuantasLeidas = ({ estado }: Final<Estado>): number =>
  estado.trozos.filter(({ texto }) => texto !== null).length;

/** Cuántas instrucciones lee el que ha empezado tarde antes de que una empiece donde una de las buenas. */
function cuantasTarda([bien, tarde]: readonly [Final<Estado>, Final<Estado>]): number {
  const buenas = new Set(bien.estado.trozos.map(({ lugar }) => lugar));
  const primera = tarde.estado.trozos.findIndex(({ lugar }) => buenas.has(lugar));
  return primera === -1 ? tarde.estado.trozos.length : primera;
}

/** La función del capítulo que suma un array, compilada para x86-64. */
const SUMA = [
  '48 85 f6 7e 18 31 c9 31 c0 0f 1f 80 00 00 00 00',
  '48 03 04 cf 48 ff c1 48 39 ce 75 f4 c3 31 c0 c3',
].join(' ');

export const mesaDelDecodificador: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha: {
    id: 'ins-decodificador',
    titulo: 'El decodificador',
    resumen: 'Lee unos bytes con el reglamento de x86-64, de AArch64 o de RISC-V, y dice qué es cada bit.',
    representa: [
      'Cuánto mide cada instrucción, qué hace y para qué sirve cada uno de sus campos.',
      'Que los mismos bytes son otra cosa con otro reglamento, o si se empieza a leer por otro sitio.',
      'El texto de cada instrucción, igual que lo escribe LLVM. Se ha comparado con él en miles de casos.',
    ],
    omite: [
      'Conoce las instrucciones corrientes de enteros, de memoria y de salto. De las vectoriales, las de números con coma y casi todas las del sistema dice que no las sabe leer, y eso no quiere decir que no existan.',
      'Con más de 16 bytes dice qué instrucciones son, pero no separa sus campos. Se ven las últimas que ha leído.',
      'Cuando no entiende un byte sigue por el siguiente. Un procesador se detendría y avisaría al sistema operativo.',
    ],
    fuentes: [
      { recurso: 'intel-2025-sdm-vol2a', lugar: 'cap. 2' },
      { recurso: 'riscv-2026-isa-spec', lugar: '§2.1.2' },
    ],
  },
  motor,
  escenarios: [
    {
      id: 'mismos-bytes',
      titulo: 'Los mismos cuatro bytes',
      invitacion: 'Lee los bytes `48 03 04 cf` con dos reglamentos. Después pruébalos con el de AArch64.',
      configuracion: { isa: 'x86-64', bytes: '48 03 04 cf', desde: 0 },
      comparar: {
        rotulos: ['x86-64', 'RISC-V'],
        configuracion: { isa: 'riscv64', bytes: '48 03 04 cf', desde: 0 },
      },
      horizonte: 6,
      fotogramas: [0, 1],
      prediccion: {
        pregunta: '¿Cuántas instrucciones son esos cuatro bytes, primero para x86-64 y después para RISC-V?',
        opciones: ['Una y una', 'Una y dos', 'Dos y una', 'Cuatro y una'],
        segun: 'las-dos-historias',
        correcta: ([x86, riscv]) =>
          ['1 1', '1 2', '2 1', '4 1'].indexOf(`${cuantasLeidas(x86)} ${cuantasLeidas(riscv)}`),
        explicacion: ([x86, riscv]) =>
          `Para x86-64 hay ${cuantasLeidas(x86)}, y para RISC-V, ${cuantasLeidas(riscv)}. Los bytes no llevan escrito cuánto mide cada instrucción. Lo dice el reglamento.`,
      },
    },
    {
      id: 'empezar-tarde',
      titulo: 'Empezar un byte tarde',
      invitacion:
        'La misma función, leída desde su primer byte y desde el segundo. Prueba después a empezar por otros.',
      configuracion: { isa: 'x86-64', bytes: SUMA, desde: 0 },
      comparar: {
        rotulos: ['Desde el primero', 'Desde el segundo'],
        configuracion: { isa: 'x86-64', bytes: SUMA, desde: 1 },
      },
      horizonte: 30,
      fotogramas: [0, 1, 3],
      prediccion: {
        pregunta:
          '¿Cuántas instrucciones falsas lee el que empieza tarde antes de volver a coincidir con el otro?',
        opciones: ['Una', 'Dos', 'Tres o más', 'No vuelve a coincidir'],
        segun: 'las-dos-historias',
        correcta: (finales) => {
          const cuantas = cuantasTarda(finales);
          if (cuantas === finales[1].estado.trozos.length) return 3;
          return Math.min(cuantas, 3) - 1;
        },
        explicacion: (finales) =>
          `Lee ${cuantasTarda(finales) === 1 ? 'una' : String(cuantasTarda(finales))} y ya coincide. Nadie se ha dado cuenta del error: basta que una de las falsas acabe donde acababa una de verdad.`,
      },
    },
    {
      id: 'campos-fijos',
      titulo: 'Los cuatro formatos de RISC-V',
      invitacion:
        'Son un `add`, un `ld`, un `sd` y un `lui`. Busca los bits 19 a 15 en cada uno y mira para qué sirven.',
      configuracion: {
        isa: 'riscv64',
        bytes: '33 86 c6 00 83 36 05 00 23 30 d5 00 37 05 01 00',
        desde: 0,
      },
      horizonte: 6,
      fotogramas: [0, 1, 2, 3, 4],
    },
    {
      id: 'libre',
      titulo: 'Tus propios bytes',
      invitacion: 'Escribe los bytes que quieras, en hexadecimal, y elige con qué reglamento se leen.',
      configuracion: { isa: 'x86-64', bytes: 'b8 00 00 00 00', desde: 0 },
      horizonte: 64,
      fotogramas: [0, 1],
    },
  ],
};

export default registrar(mesaDelDecodificador);
