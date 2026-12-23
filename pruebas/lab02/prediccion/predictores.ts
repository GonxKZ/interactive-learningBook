/** Los predictores que se contrastan y cómo se pasa por ellos una traza de saltos reales. */
import { ajustar, apostar, aprender, empezar } from '#dominio/laboratorios/lab02/prediccion/predictores.ts';
import type { ConfiguracionDelPredictor } from '#dominio/laboratorios/lab02/prediccion/tipos.ts';

const BASE: Omit<ConfiguracionDelPredictor, 'tipo' | 'contadores'> = {
  bitsDeHistoria: 0,
  historias: [],
  entradasPorTabla: 2,
  bitsDeEtiqueta: 2,
  pila: 0,
  empiezanEn: 1,
};

const tage = (contadores: number, entradasPorTabla: number): ConfiguracionDelPredictor => ({
  ...BASE,
  tipo: 'tage',
  contadores,
  entradasPorTabla,
  bitsDeEtiqueta: 8,
  historias: [4, 8, 16, 32],
});

/** Cada predictor con tablas grandes y con tablas tan pequeñas que los saltos chocan sin parar. */
export const PREDICTORES_CONTRASTADOS: readonly ConfiguracionDelPredictor[] = [
  { ...BASE, tipo: 'no-se-toma', contadores: 1 },
  { ...BASE, tipo: 'se-toma', contadores: 1 },
  { ...BASE, tipo: 'hacia-atras', contadores: 1 },
  { ...BASE, tipo: 'un-bit', contadores: 8 },
  { ...BASE, tipo: 'un-bit', contadores: 1024 },
  { ...BASE, tipo: 'dos-bits', contadores: 8 },
  { ...BASE, tipo: 'dos-bits', contadores: 1024 },
  { ...BASE, tipo: 'gshare', contadores: 4096, bitsDeHistoria: 12 },
  { ...BASE, tipo: 'gshare', contadores: 256, bitsDeHistoria: 20 },
  tage(64, 32),
  tage(1024, 512),
];

/**
 * El predictor que lleva dentro Cachegrind (`cachegrind/cg_branchpred.c` de Valgrind 3.26.0): 16 384 contadores
 * de dos bits que empiezan a cero. El índice pone siete resultados de historia al lado de los siete bits de
 * abajo de la dirección, sin mezclarlos. Es nuestro gshare si la dirección se sube siete bits, porque
 * entonces el XOR no junta nada: solo cambia de sitio los contadores.
 */
export const EL_DE_CACHEGRIND: ConfiguracionDelPredictor = {
  ...BASE,
  tipo: 'gshare',
  contadores: 16_384,
  bitsDeHistoria: 7,
  empiezanEn: 0,
};

export const comoCachegrind = (direccion: number): number => (direccion & 127) << 9;

export const nombreDe = (predictor: ConfiguracionDelPredictor): string => {
  const { tipo, contadores, bitsDeHistoria, entradasPorTabla } = predictor;
  switch (tipo) {
    case 'no-se-toma':
    case 'se-toma':
    case 'hacia-atras':
      return tipo;
    case 'un-bit':
    case 'dos-bits':
      return `${tipo}, ${String(contadores)} contadores`;
    case 'gshare':
      return `${tipo}, ${String(contadores)} contadores y ${String(bitsDeHistoria)} resultados`;
    case 'tage':
      return `${tipo}, ${String(contadores)} contadores y 4 tablas de ${String(entradasPorTabla)}`;
  }
};

/** La orden de `referencia.c` para el mismo predictor. */
export const argumentosDe = (predictor: ConfiguracionDelPredictor): readonly string[] =>
  [
    predictor.tipo,
    predictor.contadores,
    predictor.bitsDeHistoria,
    predictor.entradasPorTabla,
    predictor.bitsDeEtiqueta,
    predictor.empiezanEn ?? 1,
    ...predictor.historias,
  ].map(String);

export interface Pasada {
  readonly saltos: number;
  readonly fallos: number;
  /** FNV-1a de 64 bits de la serie de apuestas: si coincide, todas las apuestas son iguales. */
  readonly huella: string;
}

const TOMADO = 2 ** 31;
const PRIMO = 1_099_511_628_211n;

/**
 * Pasa por un predictor una traza de `grabar.c`: parejas de dirección y destino, con el bit 31 del destino a
 * uno si el salto se tomó. `direccionDe` cambia las direcciones antes de que las vea el predictor.
 */
export function pasarTraza(
  pedido: ConfiguracionDelPredictor,
  traza: ArrayLike<number>,
  direccionDe: (direccion: number) => number = (direccion) => direccion,
): Pasada {
  const predictor = ajustar(pedido);
  let recuerdos = empezar(predictor);
  let huella = 14_695_981_039_346_656_037n;
  let fallos = 0;
  for (let lugar = 0; lugar < traza.length; lugar += 2) {
    const resultado = traza[lugar + 1] ?? 0;
    const tomado = resultado >= TOMADO;
    const salto = { sitio: 0, tomado, destino: resultado % TOMADO };
    const sitio = { pc: direccionDe(traza[lugar] ?? 0), clase: 'condicional', texto: '' } as const;
    const apuesta = apostar(predictor, recuerdos, sitio, salto.destino);
    if (apuesta.tomado !== tomado) fallos += 1;
    huella = BigInt.asUintN(64, (huella ^ (apuesta.tomado ? 1n : 0n)) * PRIMO);
    ({ recuerdos } = aprender(predictor, recuerdos, sitio, salto, apuesta));
  }
  return { saltos: traza.length / 2, fallos, huella: huella.toString(16).padStart(16, '0') };
}
