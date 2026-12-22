/**
 * La pila, el programa y tres registros, puestos sobre la página.
 *
 * Los bytes no los escribe esta lámina: los saca de la máquina de `ins-pila-paso-a-paso`, que ejecuta el programa
 * instrucción a instrucción. Cada ficha de la bandeja es un byte de la memoria, con el valor que tiene en ese paso.
 * Las que acaban de cambiar llevan luz. El material dice qué se guardó en cada sitio: cobre para una dirección de
 * vuelta, aluminio para un registro, oro para el canario y papel para las letras.
 */
import { valorDe } from '#dominio/instrumentos/ins-paso-a-paso/maquina.ts';
import { comoDireccion, deHex } from '#dominio/instrumentos/ins-paso-a-paso/numeros.ts';
import { idDeLinea, lineaEn } from '#dominio/instrumentos/ins-paso-a-paso/programa.ts';
import { mesaDeLaPila } from '#dominio/instrumentos/ins-pila-paso-a-paso/instrumento.ts';
import type { Estado } from '#dominio/instrumentos/ins-pila-paso-a-paso/instrumento.ts';
import { marcoDe, RSP, zonaDeLaPila } from '#dominio/instrumentos/ins-pila-paso-a-paso/marcos.ts';
import type { Marco, Nota } from '#dominio/instrumentos/ins-pila-paso-a-paso/marcos.ts';
import { SALUDA_CON_CANARIO } from '#dominio/instrumentos/ins-pila-paso-a-paso/programas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export type { Estado } from '#dominio/instrumentos/ins-pila-paso-a-paso/instrumento.ts';

/** El programa después de tantas instrucciones, con esa entrada. */
export function trasEjecutar(entrada: string, instrucciones: number): Estado {
  const { motor } = mesaDeLaPila;
  let estado = motor.iniciar({ programa: SALUDA_CON_CANARIO, entrada, sinRed: true });
  for (let hechas = 0; hechas < instrucciones; hechas += 1) {
    estado = motor.reducir(estado, { tipo: 'ejecutar' }).estado;
  }
  return estado;
}

const LARGO = 'A'.repeat(48);
/** Un estado por cada paso de cada recorrido de la lámina. */
export const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  entrar: [3, 4, 5, 7, 9].map((cuantas) => trasEjecutar('Ada', cuantas)),
  volver: [19, 21, 23, 24, 25].map((cuantas) => trasEjecutar('Ada', cuantas)),
  desbordar: [16, 17, 18, 21, 23].map((cuantas) => trasEjecutar(LARGO, cuantas)),
};

/* ---- Medidas, en centímetros de papel ---- */

const FICHA = { ancho: 1, alto: 0.24, fondo: 0.86, paso: 1.06 } as const;
const FILA = 1.08;
const BANDEJA = 0.3;
const MARCO = 0.16;
const PALABRAS = 14;
const FONDO = PALABRAS * FILA;
const ANCHO = 8 * FICHA.paso + 0.5;
const CODIGO_X = -12.4;
const REGISTROS_X = 9.2;
const LINEA = 0.52;
/** Los 128 bytes de la zona roja, de 8 en 8. */
const ZONA_ROJA = 16;

/** La fila 0 es la de direcciones más altas, y está al fondo. */
const zDeLaFila = (fila: number): number => -FONDO / 2 + (fila + 0.5) * FILA;
/** El byte de menos peso queda a la derecha. */
const xDelByte = (lugar: number): number => (3.5 - lugar) * FICHA.paso;

const TURNOS = { hilos: 0, lados: 0.25, zona: 0.5, fichas: 0.75, marcos: 1 } as const;

const cimaDe = ({ maquina }: Estado): number => Number(valorDe(maquina, RSP));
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
    default:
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

const TECHO = ((): number => {
  const zona = zonaDeLaPila(trasEjecutar('', 0).maquina);
  return zona === null ? 0 : zona.base + zona.bytes.length;
})();
const filaDe = (direccion: number): number => (TECHO - direccion) / 8 - 1;
const direccionDe = (fila: number): number => TECHO - 8 * (fila + 1);

/** Cuánto se levanta cada marco: los de arriba más, para que se vean todos desde delante. */
const subeEl = (marco: Marco | null, cuantos: number): number =>
  marco === null ? 0 : 1.6 * (cuantos - marco.numero);

const comoTexto = (byte: number): string => byte.toString(16).padStart(2, '0');
const esLetra = (byte: number): boolean => byte > 32 && byte < 127;

function fichas(estado: Estado, antes: Estado): readonly Solido[] {
  const { maquina, marcos, notas } = estado;
  const bytes = zonaDeLaPila(maquina)?.bytes ?? [];
  const deAntes = zonaDeLaPila(antes.maquina)?.bytes ?? [];
  const cima = cimaDe(estado);
  return Array.from({ length: PALABRAS }, (_, fila) => fila).flatMap((fila): readonly Solido[] => {
    const direccion = direccionDe(fila);
    const marco = direccion + 8 <= cima ? null : marcoDe(marcos, direccion);
    const nota = notas.find((una) => una.direccion === direccion);
    const { pieza, material } = claseDe(nota, marco, fila);
    const y = BANDEJA + (marco === null ? 0 : MARCO);
    return Array.from({ length: 8 }, (_nada, lugar): Solido => {
      const donde = bytes.length - 8 * (fila + 1) + lugar;
      const byte = bytes[donde] ?? 0;
      return {
        id: `byte-${fila}-${lugar}`,
        pieza,
        forma: 'caja',
        en: [xDelByte(lugar), y, zDeLaFila(fila)],
        mide: [FICHA.ancho, marco === null ? FICHA.alto / 2 : FICHA.alto, FICHA.fondo],
        material,
        tono: marco === null ? -0.25 : 0,
        luz: byte === (deAntes[donde] ?? 0) ? 0 : 1,
        aparte: [0, subeEl(marco, marcos.length) + (marco === null ? 0 : 1.1), 0],
        turno: TURNOS.fichas,
        impresos: [
          { texto: comoTexto(byte), en: [esLetra(byte) ? -0.16 : 0, 0], cuerpo: 0.42, letra: 'codigo' },
          ...(esLetra(byte) && marco !== null
            ? [
                {
                  texto: String.fromCodePoint(byte),
                  en: [0.32, 0.2] as const,
                  cuerpo: 0.3,
                  tinta: 'acento' as const,
                  letra: 'codigo' as const,
                },
              ]
            : []),
        ],
      };
    });
  });
}

function bandejas({ marcos, ...estado }: Estado): readonly Solido[] {
  const cima = cimaDe({ marcos, ...estado });
  return marcos.map(({ numero, funcion, techo }, cual): Solido => {
    const primera = techo === null ? 0 : filaDe(techo);
    const siguiente = marcos[cual + 1]?.techo;
    const ultima = filaDe(siguiente === undefined || siguiente === null ? cima : siguiente + 8);
    const filas = Math.max(0.05, ultima - primera + 1);
    return {
      id: `marco-${numero}`,
      pieza: 'marco',
      forma: 'caja',
      en: [-1.3, BANDEJA, zDeLaFila(primera) + ((filas - 1) * FILA) / 2],
      mide: [ANCHO + 2.6, MARCO, filas * FILA - 0.1],
      material: 'laca',
      tono: numero % 2 === 0 ? 0.25 : -0.2,
      aparte: [0, 1.6 * (marcos.length - numero), 0],
      turno: TURNOS.marcos,
      impresos: [
        {
          texto: funcion,
          en: [-ANCHO / 2 + 0.05, -(filas * FILA) / 2 + 0.45],
          cuerpo: 0.36,
          tinta: 'claro',
          letra: 'codigo',
        },
      ],
    };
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

/** Una línea del programa. No se dibuja la función a la que nadie llama. */
interface Tira {
  readonly numero: number;
  readonly z: number;
}
const TIRAS = ((): readonly Tira[] => {
  const { programa } = trasEjecutar('', 0);
  const hasta = programa.etiquetas.find(({ nombre }) => nombre === 'nadie_la_llama')?.direccion ?? 0;
  const lineas = programa.lineas.filter(({ direccion }) => direccion < hasta);
  return lineas.map(({ numero }, cual) => ({ numero, z: (cual - (lineas.length - 1) / 2) * LINEA }));
})();
const zDeLaLinea = (numero: number): number | null => TIRAS.find((tira) => tira.numero === numero)?.z ?? null;

function programa({ maquina, programa: { lineas } }: Estado): readonly Solido[] {
  const pc = deHex(maquina.pc);
  return TIRAS.flatMap(({ numero, z }): readonly Solido[] => {
    const linea = lineas.find((una) => una.numero === numero);
    if (linea === undefined) return [];
    const toca = BigInt(linea.direccion) === pc && maquina.final === null;
    return [
      {
        id: idDeLinea(linea),
        pieza: 'codigo',
        forma: 'caja',
        en: [CODIGO_X, toca ? 0.12 : 0, z],
        mide: [6.6, 0.16, LINEA - 0.08],
        material: 'papel',
        luz: toca ? 1 : 0,
        aparte: [-2.5, 0, 0],
        turno: TURNOS.lados,
        impresos: [{ texto: linea.texto, en: [0, 0], cuerpo: 0.3, letra: 'codigo' }],
      },
    ];
  });
}

interface Tarjeta {
  readonly pieza: 'rsp' | 'rbp' | 'rip';
  readonly z: number;
  readonly valor: number;
}
const tarjetasDe = (estado: Estado): readonly Tarjeta[] => [
  { pieza: 'rip', z: -5.4, valor: Number(deHex(estado.maquina.pc)) },
  { pieza: 'rbp', z: 0, valor: Number(valorDe(estado.maquina, RBP)) },
  { pieza: 'rsp', z: 3.6, valor: cimaDe(estado) },
];

const enElTablero = (direccion: number): boolean => {
  const fila = filaDe(direccion);
  return fila >= 0 && fila < PALABRAS;
};

function registros(estado: Estado): readonly Solido[] {
  const { maquina } = estado;
  const original = maquina.zonas.find(({ id }) => id === 'hilo')?.bytes.slice(40, 48) ?? [];
  return [
    {
      id: 'soporte-de-registros',
      pieza: 'registros',
      forma: 'caja',
      en: [REGISTROS_X, 0, -0.9],
      mide: [5.4, 0.12, 11.6],
      material: 'carton',
      aparte: [2.5, 0, 0],
      turno: TURNOS.lados,
    },
    ...tarjetasDe(estado).map(({ pieza, z, valor }): Solido => ({
      id: `tarjeta-${pieza}`,
      pieza,
      forma: 'caja',
      en: [REGISTROS_X, 0.12, z],
      mide: [4.8, 0.3, 1.9],
      material: 'electrodo',
      aparte: [2.5, 1.2, 0],
      turno: TURNOS.lados,
      impresos: [
        { texto: pieza, en: [0, -0.45], cuerpo: 0.5, tinta: 'claro', letra: 'codigo' },
        { texto: comoDireccion(valor), en: [0, 0.35], cuerpo: 0.42, tinta: 'claro', letra: 'codigo' },
      ],
    })),
    {
      id: 'canario-original',
      pieza: 'original',
      forma: 'caja',
      en: [REGISTROS_X, 0, 7],
      mide: [5.4, 0.3, 1.3],
      material: 'oro',
      aparte: [2.5, 0, 0],
      turno: TURNOS.lados,
      impresos: [
        {
          texto: original.toReversed().map(comoTexto).join(' '),
          en: [0, 0],
          cuerpo: 0.38,
          letra: 'codigo',
        },
      ],
    },
  ];
}

const hilo = (id: string, pieza: string, en: V3, hasta: V3, arco: number): Solido => ({
  id,
  pieza,
  forma: 'hilo',
  en,
  hasta,
  radio: 0.06,
  arco,
  material: 'cobre',
  aparte: [0, 9, 0],
  turno: TURNOS.hilos,
});

/** Los que van de un número al sitio que señala. Si el sitio no se ve, no hay hilo. */
function hilos(estado: Estado): readonly Solido[] {
  const { marcos, maquina, programa: suPrograma } = estado;
  const alto = BANDEJA + MARCO + FICHA.alto;
  const deTarjetas = tarjetasDe(estado).flatMap(({ pieza, z, valor }): readonly Solido[] =>
    pieza !== 'rip' && enElTablero(valor)
      ? [
          hilo(
            `hilo-${pieza}`,
            pieza,
            [REGISTROS_X - 2.4, 0.4, z],
            [ANCHO / 2, alto, zDeLaFila(filaDe(valor))],
            1.4,
          ),
        ]
      : [],
  );
  const linea = lineaEn(suPrograma, deHex(maquina.pc));
  const zDelContador = linea === null ? null : zDeLaLinea(linea.numero);
  const delContador =
    zDelContador === null || maquina.final !== null
      ? []
      : [hilo('hilo-rip', 'rip', [REGISTROS_X - 2.4, 0.4, -5.4], [CODIGO_X + 3.3, 0.3, zDelContador], 5)];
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
            [CODIGO_X + 3.3, 0.16, z],
            2,
          ),
        ];
  });
  return [...deTarjetas, ...delContador, ...deVuelta];
}

const zonaRoja = (estado: Estado): Solido => ({
  id: 'zona-roja',
  pieza: 'zona-roja',
  forma: 'caja',
  en: [0, BANDEJA + 0.2, zDeLaFila(filaDe(cimaDe(estado)) + 1) + ((ZONA_ROJA - 1) * FILA) / 2],
  mide: [ANCHO, 0.05, ZONA_ROJA * FILA - 0.1],
  material: 'vidrio',
  aparte: [0, 6, 0],
  turno: TURNOS.zona,
});

/** Lo que hay en la mesa después de una instrucción. Llevan luz los bytes que no valen lo mismo que en `antes`. */
export const montaje = (estado: Estado, antes: Estado = estado): Montaje => ({
  metros: 0.01,
  pose: { mira: [-1.6, 0, 0.6], distancia: 34, grados: -12, altura: 56 },
  solidos: [
    TABLERO,
    ...bandejas(estado),
    ...fichas(estado, antes),
    zonaRoja(estado),
    ...programa(estado),
    ...registros(estado),
    ...hilos(estado),
  ],
});
