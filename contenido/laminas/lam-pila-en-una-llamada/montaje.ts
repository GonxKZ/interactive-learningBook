/**
 * La pila, el programa y tres registros, puestos sobre la página.
 *
 * Los bytes no los escribe esta lámina: los saca de la máquina de `ins-pila-paso-a-paso`, que ejecuta el programa
 * instrucción a instrucción. Cada ficha de la bandeja es un byte de la memoria, con el valor que tiene en ese paso.
 * Lo que acaba de cambiar lleva luz. El material dice qué se guardó en cada sitio: cobre para una dirección de
 * vuelta, aluminio para un registro, oro para el canario y papel para las letras.
 */
import { valorDe } from '#dominio/instrumentos/ins-paso-a-paso/maquina.ts';
import { comoDireccion, deHex } from '#dominio/instrumentos/ins-paso-a-paso/numeros.ts';
import { idDeLinea, lineaEn } from '#dominio/instrumentos/ins-paso-a-paso/programa.ts';
import { avanzar, mesaDeLaPila, TECHO } from '#dominio/instrumentos/ins-pila-paso-a-paso/instrumento.ts';
import type { Estado as Ejecucion } from '#dominio/instrumentos/ins-pila-paso-a-paso/instrumento.ts';
import { marcoDe, RSP, zonaDeLaPila } from '#dominio/instrumentos/ins-pila-paso-a-paso/marcos.ts';
import type { Marco, Nota } from '#dominio/instrumentos/ins-pila-paso-a-paso/marcos.ts';
import { SALUDA_CON_CANARIO } from '#dominio/instrumentos/ins-pila-paso-a-paso/programas.ts';
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Cómo está el programa y cómo estaba en el paso anterior. Lleva luz lo que no vale lo mismo. */
export interface Estado {
  readonly ahora: Ejecucion;
  readonly antes: Ejecucion;
}
/** Sin nada que acabe de cambiar. */
export const quieto = (ahora: Ejecucion): Estado => ({ ahora, antes: ahora });

/** Lo que ya se ha ejecutado con cada entrada, de instrucción en instrucción. */
const EJECUCIONES = new Map<string, Ejecucion[]>();
/**
 * El programa después de tantas instrucciones, con esa entrada. Se ensambla y se ejecuta una sola vez: la página espera
 * a que esto acabe, y casi todos los pasos son un tramo de la misma ejecución.
 */
export function trasEjecutar(entrada: string, instrucciones: number): Ejecucion {
  const hechas = EJECUCIONES.get(entrada) ?? [];
  let ultima =
    hechas.at(-1) ?? mesaDeLaPila.motor.iniciar({ programa: SALUDA_CON_CANARIO, entrada, sinRed: true });
  if (hechas.length === 0) {
    hechas.push(ultima);
    EJECUCIONES.set(entrada, hechas);
  }
  while (hechas.length <= instrucciones) {
    ultima = avanzar(ultima);
    hechas.push(ultima);
  }
  return hechas[instrucciones] ?? ultima;
}

/** Los pasos de un recorrido, por las instrucciones que se han ejecutado en cada uno. */
function contar(entrada: string, instrucciones: readonly number[]): readonly Estado[] {
  const todas = instrucciones.map((cuantas) => trasEjecutar(entrada, cuantas));
  return todas.map((ahora, paso) => ({ ahora, antes: todas[paso - 1] ?? ahora }));
}
/** Un estado por cada paso de cada recorrido de la lámina. */
export const PASOS = {
  entrar: contar('Ada', [3, 4, 5, 7, 9]),
  volver: contar('Ada', [19, 21, 23, 24, 25]),
  desbordar: contar('A'.repeat(48), [16, 17, 18, 21, 23]),
} as const satisfies Readonly<Record<string, readonly Estado[]>>;
/** En el papel, `saluda` ya tiene el nombre: es cuando se ven todas las piezas a la vez. */
export const REPOSO: Estado = quieto(trasEjecutar('Ada', 19));
export const estadoDelPaso = ((recorrido, paso) =>
  suPaso<Estado>(PASOS[suRecorrido(PASOS, recorrido)], paso)) satisfies EstadoDelPaso<Estado>;

/* ---- Medidas, en centímetros de papel ----
 *
 * De izquierda a derecha: `rip`, el programa, la pila y los dos registros que la señalan. Cada registro va al lado
 * de lo que señala y se mueve con ello, así que ningún hilo cruza por encima de los bytes.
 */

const FICHA = { ancho: 1, alto: 0.24, fondo: 0.86, paso: 1.06 } as const;
const FILA = 1.08;
const BANDEJA = 0.3;
const MARCO = 0.16;
const PALABRAS = 14;
const FONDO = PALABRAS * FILA;
const ANCHO = 8 * FICHA.paso + 0.5;
/** Lo que sobresale la placa de un marco por la izquierda, donde va el nombre de su función. */
const PESTANA = 2.2;
/**
 * El nombre de un marco. El primero va hacia el fondo, para que no lo tape el hilo que llega al siguiente. Los demás
 * no: al despiezar les caería encima la sombra del marco de arriba.
 */
const NOMBRE = { ancho: 1.8, alto: 0.06, fondo: 0.56, atras: 0.2 } as const;
const LINEA = { ancho: 5, paso: 0.47, entreFunciones: 0.25 } as const;
const CODIGO_X = -ANCHO / 2 - PESTANA - 1.9 - LINEA.ancho / 2;
const TARJETA = { ancho: 3.6, alto: 0.3, fondo: 1.4 } as const;
const REGISTROS_X = ANCHO / 2 + 1.1 + TARJETA.ancho / 2;
const CONTADOR = { ancho: 1.9, fondo: 1.1 } as const;
const CONTADOR_X = CODIGO_X - LINEA.ancho / 2 - 0.1 - CONTADOR.ancho / 2;
const LARGUERO = 0.16;

/** La fila 0 es la de direcciones más altas, y está al fondo. */
const zDeLaFila = (fila: number): number => -FONDO / 2 + (fila + 0.5) * FILA;
/** El byte de menos peso queda a la derecha. */
const xDelByte = (lugar: number): number => (3.5 - lugar) * FICHA.paso;

const TURNOS = { hilos: 0, lados: 0.25, zona: 0.5, fichas: 0.75, marcos: 1 } as const;

const cimaDe = ({ maquina }: Ejecucion): number => Number(valorDe(maquina, RSP));
const RBP = 5;

interface Clase {
  readonly pieza: string;
  readonly material: Material;
}
const LIBRE: Clase = { pieza: 'libre', material: 'papel' };

/** Qué pieza de la lámina es cada fila, y de qué está hecha. */
function claseDe(nota: Nota | undefined, marco: Marco | null, fila: number): Clase {
  if (marco === null) return LIBRE;
  switch (nota?.contenido.tipo) {
    case 'vuelta':
      return { pieza: 'vuelta', material: 'cobre' };
    case 'registro':
      return { pieza: 'guardado', material: 'aluminio' };
    case 'canario':
      return { pieza: 'canario', material: 'oro' };
    case 'datos':
    case undefined:
      break;
  }
  if (marco.techo === null) return { pieza: 'pila', material: 'carton' };
  // Debajo del registro guardado, `saluda` reserva cuatro filas: el canario, el relleno y las dos del array.
  const desdeElPrincipio = fila - filaDe(marco.techo);
  if (desdeElPrincipio === 2) return { pieza: 'canario', material: 'carton' };
  return desdeElPrincipio === 3
    ? { pieza: 'relleno', material: 'carton' }
    : { pieza: 'nombre', material: 'papel' };
}

const filaDe = (direccion: number): number => (TECHO - direccion) / 8 - 1;
const direccionDe = (fila: number): number => TECHO - 8 * (fila + 1);

const ESCALON = 1.1;
/**
 * Cuánto se levanta cada marco: los de arriba más, para que se vean todos desde delante. Se cuenta por su puesto y no
 * por su número, que salta cuando una función ya ha vuelto.
 */
const subeEl = (marco: Marco, marcos: readonly Marco[]): number =>
  ESCALON * marcos.filter(({ numero }) => numero >= marco.numero).length;

/**
 * Cuánto se levantan los bytes libres y el marco abierto de la zona roja. Si se quedan en el tablero, el borde de la
 * sombra del último marco les parte las cifras por la mitad.
 */
const SUBE_LO_LIBRE = { bytes: 1.3, zonaRoja: 1 } as const;
/** Cuánto se levantan los bytes de una fila. Los de un marco, por encima de él. */
const subenLosBytes = (marco: Marco | null, marcos: readonly Marco[]): number =>
  marco === null ? SUBE_LO_LIBRE.bytes : subeEl(marco, marcos) + 0.8;

const comoTexto = (byte: number): string => byte.toString(16).padStart(2, '0');
const esLetra = (byte: number): boolean => byte > 32 && byte < 127;

/** Lo que vale el byte que hay en esa dirección. */
function byteEn({ maquina }: Ejecucion, direccion: number): number {
  const zona = zonaDeLaPila(maquina);
  return zona?.bytes[direccion - zona.base] ?? 0;
}

function fichas({ ahora, antes }: Estado): readonly Solido[] {
  const { marcos, notas } = ahora;
  const cima = cimaDe(ahora);
  return Array.from({ length: PALABRAS }, (_, fila) => fila).flatMap((fila): readonly Solido[] => {
    const direccion = direccionDe(fila);
    const marco = direccion + 8 <= cima ? null : marcoDe(marcos, direccion);
    const nota = notas.find((una) => una.direccion === direccion);
    const { pieza, material } = claseDe(nota, marco, fila);
    const y = BANDEJA + (marco === null ? 0 : MARCO);
    return Array.from({ length: 8 }, (_nada, lugar): Solido => {
      const byte = byteEn(ahora, direccion + lugar);
      const seLee = marco !== null && esLetra(byte);
      return {
        id: `byte-${fila}-${lugar}`,
        pieza,
        forma: 'caja',
        en: [xDelByte(lugar), y, zDeLaFila(fila)],
        mide: [FICHA.ancho, marco === null ? FICHA.alto / 2 : FICHA.alto, FICHA.fondo],
        material,
        tono: marco === null ? -0.25 : 0,
        luz: byte === byteEn(antes, direccion + lugar) ? 0 : 1,
        aparte: [0, subenLosBytes(marco, marcos), 0],
        turno: TURNOS.fichas,
        impresos: [
          {
            texto: comoTexto(byte),
            en: [seLee ? -0.18 : 0, 0],
            cuerpo: marco === null ? 0.56 : 0.51,
            letra: 'codigo',
          },
          ...(seLee ? [{ texto: String.fromCodePoint(byte), en: [0.305, 0] as const, cuerpo: 0.51 }] : []),
        ],
      };
    });
  });
}

function bandejas(ahora: Ejecucion): readonly Solido[] {
  const { marcos } = ahora;
  const cima = cimaDe(ahora);
  return marcos.flatMap((marco, cual): readonly Solido[] => {
    const { numero, funcion, techo } = marco;
    const primera = techo === null ? 0 : filaDe(techo);
    const siguiente = marcos[cual + 1]?.techo;
    const ultima = filaDe(siguiente === undefined || siguiente === null ? cima : siguiente + 8);
    const filas = Math.max(0.05, ultima - primera + 1);
    const suyo = {
      pieza: 'marco',
      forma: 'caja',
      aparte: [0, subeEl(marco, marcos), 0],
      turno: TURNOS.marcos,
    } as const;
    return [
      {
        ...suyo,
        id: `marco-${numero}`,
        en: [-PESTANA / 2, BANDEJA, zDeLaFila(primera) + ((filas - 1) * FILA) / 2],
        mide: [ANCHO + PESTANA, MARCO, filas * FILA - 0.1],
        material: 'laca',
        tono: numero % 2 === 0 ? 0.25 : -0.2,
      },
      // En papel: encima de la laca, la sombra de un hilo parte el nombre.
      {
        ...suyo,
        id: `marco-${numero}-nombre`,
        en: [-(PESTANA + ANCHO) / 2, BANDEJA + MARCO, zDeLaFila(primera) - (cual === 0 ? NOMBRE.atras : 0)],
        mide: [NOMBRE.ancho, NOMBRE.alto, NOMBRE.fondo],
        material: 'papel',
        impresos: [{ texto: funcion, en: [0, 0], cuerpo: 0.42, letra: 'codigo' }],
      },
    ];
  });
}

const TABLERO: Solido = {
  id: 'tablero',
  pieza: 'pila',
  forma: 'caja',
  en: [0, 0, 0],
  mide: [ANCHO + 0.5, BANDEJA, FONDO + 0.5],
  material: 'carton',
};

/** El programa sin la función a la que nadie llama. Cada función, un poco apartada de la anterior. */
interface Tira {
  readonly numero: number;
  readonly z: number;
  /** El nombre de la función, en la primera de las suyas. */
  readonly abre: string | null;
}
const TIRAS = ((): readonly Tira[] => {
  const funciones = REPOSO.ahora.funciones.filter(({ nombre }) => nombre !== 'nadie_la_llama');
  const cuantas = funciones.reduce((suma, { lineas }) => suma + lineas.length, 0);
  const fondo = (cuantas - 1) * LINEA.paso + (funciones.length - 1) * LINEA.entreFunciones;
  return funciones
    .flatMap(({ nombre, lineas }, funcion) =>
      lineas.map(({ numero }, cual) => ({ numero, funcion, abre: cual === 0 ? nombre : null })),
    )
    .map(({ numero, funcion, abre }, puesto) => ({
      numero,
      abre,
      z: puesto * LINEA.paso + funcion * LINEA.entreFunciones - fondo / 2,
    }));
})();
const FONDO_DEL_PROGRAMA = 2 * Math.abs(TIRAS[0]?.z ?? 0) + LINEA.paso;
const zDeLaLinea = (numero: number): number | null => TIRAS.find((tira) => tira.numero === numero)?.z ?? null;

/** El centro de un texto de código que empieza a `desde` del canto izquierdo. */
const alineado = (texto: string, cuerpo: number, ancho: number, desde: number): number =>
  -ancho / 2 + desde + (texto.length * cuerpo * 0.6) / 2;

function programa({ maquina, programa: { lineas } }: Ejecucion): readonly Solido[] {
  const pc = deHex(maquina.pc);
  return TIRAS.flatMap(({ numero, z, abre }): readonly Solido[] => {
    const linea = lineas.find((una) => una.numero === numero);
    if (linea === undefined) return [];
    const toca = BigInt(linea.direccion) === pc && maquina.final === null;
    return [
      {
        id: idDeLinea(linea),
        pieza: 'codigo',
        forma: 'caja',
        en: [CODIGO_X, toca ? 0.12 : 0, z],
        mide: [LINEA.ancho, 0.16, LINEA.paso - 0.07],
        material: 'papel',
        luz: toca ? 1 : 0,
        aparte: [0, 1.4, 0],
        turno: TURNOS.lados,
        impresos: [
          {
            texto: linea.texto,
            en: [alineado(linea.texto, 0.32, LINEA.ancho, 0.2), 0],
            cuerpo: 0.32,
            letra: 'codigo',
          },
          ...(abre === null
            ? []
            : [
                {
                  texto: abre,
                  en: [LINEA.ancho / 2 - 0.75, 0] as const,
                  cuerpo: 0.3,
                  tinta: 'acento' as const,
                },
              ]),
        ],
      },
    ];
  });
}

const enElTablero = (direccion: number): boolean => {
  const fila = filaDe(direccion);
  return Number.isInteger(fila) && fila >= 0 && fila < PALABRAS;
};
/** Dónde espera un registro que no señala nada de lo que se ve. */
const APARCADO = -FONDO / 2 + TARJETA.fondo / 2;

interface Puntero {
  readonly pieza: 'rsp' | 'rbp';
  readonly z: number;
  readonly valor: number;
}
/** `rsp` y `rbp`, cada uno a la altura de lo que señala. Si están muy cerca, `rsp` se queda más abajo. */
function punterosDe(estado: Ejecucion): readonly [Puntero, Puntero] {
  const [marco, cima] = [Number(valorDe(estado.maquina, RBP)), cimaDe(estado)];
  const alturaDe = (direccion: number): number =>
    enElTablero(direccion) ? Math.max(APARCADO, zDeLaFila(filaDe(direccion))) : APARCADO;
  const zDelMarco = alturaDe(marco);
  const zDeLaCima = alturaDe(cima);
  const hueco = TARJETA.fondo + 0.15;
  return [
    { pieza: 'rbp', z: zDelMarco, valor: marco },
    {
      pieza: 'rsp',
      z: Math.abs(zDeLaCima - zDelMarco) < hueco ? zDelMarco + hueco : zDeLaCima,
      valor: cima,
    },
  ];
}

const dosRenglones = (primero: string, segundo: string, ancho: number): NonNullable<Solido['impresos']> => [
  { texto: primero, en: [0, -0.3], cuerpo: 0.46, letra: 'codigo' },
  // Un registro machacado tiene cuatro cifras más, y también tiene que caber.
  {
    texto: segundo,
    en: [0, 0.32],
    cuerpo: Math.min(0.38, (ancho - 0.3) / (0.6 * segundo.length)),
    letra: 'codigo',
  },
];

function registros({ ahora, antes }: Estado): readonly Solido[] {
  const { maquina, programa: suPrograma } = ahora;
  const original = maquina.zonas.find(({ id }) => id === 'hilo')?.bytes.slice(40, 48) ?? [];
  const valores = new Map(punterosDe(antes).map(({ pieza, valor }) => [pieza, valor]));
  const linea = maquina.final === null ? lineaEn(suPrograma, deHex(maquina.pc)) : null;
  const zDelContador = linea === null ? null : zDeLaLinea(linea.numero);
  const soporte = (id: string, x: number, ancho: number, fondo: number, z: number): Solido => ({
    id,
    pieza: 'registros',
    forma: 'caja',
    en: [x, 0, z],
    mide: [ancho, 0.12, fondo],
    material: 'carton',
  });
  return [
    soporte('soporte-del-contador', CONTADOR_X, CONTADOR.ancho, FONDO_DEL_PROGRAMA + 0.7, 0),
    soporte('soporte-de-registros', REGISTROS_X, TARJETA.ancho + 0.3, FONDO - 1.9, -0.95),
    {
      id: 'tarjeta-rip',
      pieza: 'rip',
      forma: 'caja',
      en: [CONTADOR_X, 0.12, zDelContador ?? (FONDO_DEL_PROGRAMA - CONTADOR.fondo) / 2],
      mide: [CONTADOR.ancho, 0.3, CONTADOR.fondo],
      material: 'aluminio',
      luz: maquina.pc === antes.maquina.pc ? 0 : 1,
      aparte: [0, 1.4, 0],
      turno: TURNOS.lados,
      impresos: [
        { texto: 'rip', en: [0, -0.22], cuerpo: 0.42, letra: 'codigo' },
        { texto: comoDireccion(deHex(maquina.pc)), en: [0, 0.28], cuerpo: 0.32, letra: 'codigo' },
      ],
    },
    ...punterosDe(ahora).map(({ pieza, z, valor }): Solido => ({
      id: `tarjeta-${pieza}`,
      pieza,
      forma: 'caja',
      en: [REGISTROS_X, 0.12, z],
      mide: [TARJETA.ancho, TARJETA.alto, TARJETA.fondo],
      material: 'aluminio',
      luz: valores.get(pieza) === valor ? 0 : 1,
      aparte: [0, 1.4, 0],
      turno: TURNOS.lados,
      impresos: dosRenglones(pieza, comoDireccion(valor), TARJETA.ancho),
    })),
    {
      id: 'canario-original',
      pieza: 'original',
      forma: 'caja',
      en: [REGISTROS_X, 0, FONDO / 2 - TARJETA.fondo / 2],
      mide: [TARJETA.ancho + 0.3, TARJETA.alto, TARJETA.fondo],
      material: 'oro',
      aparte: [0, 1.4, 0],
      turno: TURNOS.lados,
      impresos: dosRenglones('%fs:40', original.toReversed().map(comoTexto).join(''), TARJETA.ancho),
    },
  ];
}

const hilo = (id: string, pieza: string, en: V3, hasta: V3, arco: number, sube: number): Solido => ({
  id,
  pieza,
  forma: 'hilo',
  en,
  hasta,
  radio: 0.06,
  arco,
  material: 'cobre',
  aparte: [0, sube, 0],
  turno: TURNOS.hilos,
});

/** Los que van de un número al sitio que señala. Si el sitio no se ve, no hay hilo. Se levantan con sus bytes. */
function hilos(estado: Ejecucion): readonly Solido[] {
  const { marcos, maquina, programa: suPrograma } = estado;
  const alto = BANDEJA + MARCO + FICHA.alto;
  const conLaFila = (direccion: number): number => subenLosBytes(marcoDe(marcos, direccion), marcos);
  const dePunteros = punterosDe(estado).flatMap(({ pieza, z, valor }): readonly Solido[] =>
    enElTablero(valor)
      ? [
          hilo(
            `hilo-${pieza}`,
            pieza,
            [REGISTROS_X - TARJETA.ancho / 2 + 0.1, 0.42, z],
            // En el canto: encima taparía la letra del último byte.
            [xDelByte(0) + FICHA.ancho / 2, alto - FICHA.alto / 2, zDeLaFila(filaDe(valor))],
            0.5,
            conLaFila(valor),
          ),
        ]
      : [],
  );
  const deVuelta = marcos.flatMap(({ numero, techo }): readonly Solido[] => {
    if (techo === null) return [];
    const zona = zonaDeLaPila(maquina);
    const lugar = techo - (zona?.base ?? 0);
    const valor = (zona?.bytes.slice(lugar, lugar + 8) ?? []).reduce(
      (suma, byte, cual) => suma + (BigInt(byte) << BigInt(8 * cual)),
      0n,
    );
    const destino = lineaEn(suPrograma, valor);
    const z = destino === null ? null : zDeLaLinea(destino.numero);
    return z === null
      ? []
      : [
          hilo(
            `hilo-vuelta-${numero}`,
            'vuelta',
            [-ANCHO / 2 + 0.1, alto, zDeLaFila(filaDe(techo))],
            [CODIGO_X + LINEA.ancho / 2 - 0.05, 0.16, z],
            0.9,
            conLaFila(techo),
          ),
        ];
  });
  return [...dePunteros, ...deVuelta];
}

/**
 * Un marco abierto alrededor de los primeros bytes libres. Mide 128 bytes, o sea, 16 filas, y el dibujo tiene menos:
 * por delante queda sin cerrar.
 */
function zonaRoja(estado: Ejecucion): readonly Solido[] {
  const desde = zDeLaFila(filaDe(cimaDe(estado)) + 1) - FILA / 2;
  const fondo = FONDO / 2 - desde;
  const larguero = (id: string, x: number, z: number, ancho: number, largo: number): Solido => ({
    id,
    pieza: 'zona-roja',
    forma: 'caja',
    en: [x, BANDEJA, z],
    mide: [ancho, 0.4, largo],
    material: 'tungsteno',
    aparte: [0, SUBE_LO_LIBRE.zonaRoja, 0],
    turno: TURNOS.zona,
  });
  const alLado = 4 * FICHA.paso + 0.02 + LARGUERO / 2;
  return [
    larguero('zona-roja', 0, desde + 0.05, 2 * alLado + LARGUERO, 0.1),
    larguero('zona-roja-izquierda', -alLado, desde + 0.1 + (fondo - 0.1) / 2, LARGUERO, fondo - 0.1),
    larguero('zona-roja-derecha', alLado, desde + 0.1 + (fondo - 0.1) / 2, LARGUERO, fondo - 0.1),
  ];
}

/** Lo que hay en la mesa después de una instrucción. */
export const montaje = (estado: Estado): Montaje => ({
  metros: 0.01,
  pose: { mira: [-2.3, 0, 0], distancia: 47.5, grados: -8, altura: 60 },
  solidos: [
    TABLERO,
    ...bandejas(estado.ahora),
    ...fichas(estado),
    ...zonaRoja(estado.ahora),
    ...programa(estado.ahora),
    ...registros(estado),
    ...hilos(estado.ahora),
  ],
});
