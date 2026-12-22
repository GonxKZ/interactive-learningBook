/**
 * Los predictores de saltos de la mesa `prediccion`. Cada uno hace dos cosas por separado: `apostar`, que
 * solo mira lo que recuerda, y `aprender`, que corrige los recuerdos cuando ya se sabe el resultado.
 *
 * - Un bit y dos bits por salto, en una tabla que se indexa con la dirección.
 * - gshare: la dirección mezclada con los últimos resultados (mutlu-eth-2022-lec18-branch-prediction, pág. 40).
 * - TAGE reducido: una tabla de dos bits y varias con etiqueta, cada una con más historia que la anterior
 *   (seznec-michaud-2006-tage, apartado 3.2). Sigue sus reglas para apostar, para contar la utilidad y para
 *   estrenar entradas. Le faltan tres detalles: elegir al azar entre dos tablas con sitio (aquí, la de menos
 *   historia), borrar las utilidades cada cierto tiempo y no fiarse de una entrada recién estrenada.
 */
import type {
  Aprendizaje,
  Apuesta,
  Cambio,
  ConfiguracionDelPredictor,
  EntradaConEtiqueta,
  Lectura,
  Recuerdos,
  Salto,
  Sitio,
} from './tipos.ts';

const POR_PAGINA = 64;
const MAXIMO_DE_CONTADORES = 16_384;
const MAXIMO_POR_TABLA = 1024;
const MAXIMO_DE_LA_PILA = 64;
const DESTINOS_GUARDADOS = 64;

const entero = (valor: number, minimo: number, maximo: number): number =>
  Number.isNaN(valor) ? minimo : Math.min(Math.max(Math.floor(valor), minimo), maximo);

const potenciaDeDos = (valor: number, minimo: number, maximo: number): number =>
  2 ** Math.floor(Math.log2(entero(valor, minimo, maximo)));

/** Lleva los tamaños a los que se pueden construir. */
export function ajustar(pedida: ConfiguracionDelPredictor): ConfiguracionDelPredictor {
  return {
    tipo: pedida.tipo,
    contadores: potenciaDeDos(pedida.contadores, 1, MAXIMO_DE_CONTADORES),
    bitsDeHistoria: entero(pedida.bitsDeHistoria, 0, 32),
    historias: pedida.historias.slice(0, 8).map((longitud) => entero(longitud, 1, 32)),
    entradasPorTabla: potenciaDeDos(pedida.entradasPorTabla, 2, MAXIMO_POR_TABLA),
    bitsDeEtiqueta: entero(pedida.bitsDeEtiqueta, 2, 16),
    pila: entero(pedida.pila, 0, MAXIMO_DE_LA_PILA),
    empiezanEn: entero(pedida.empiezanEn ?? 1, 0, 3),
  };
}

/** Lo que vale un contador antes de ver ningún salto. */
export const alEmpezar = ({ tipo, empiezanEn = 1 }: ConfiguracionDelPredictor): number =>
  tipo === 'un-bit' ? empiezanEn >> 1 : empiezanEn;

export function empezar(predictor: ConfiguracionDelPredictor): Recuerdos {
  const { tipo, contadores, historias, entradasPorTabla } = predictor;
  const valor = alEmpezar(predictor);
  const pagina = Array.from({ length: Math.min(contadores, POR_PAGINA) }, () => valor);
  const vacia = Array.from({ length: entradasPorTabla }, () => null);
  return {
    contadores: Array.from({ length: Math.ceil(contadores / POR_PAGINA) }, () => pagina),
    historia: 0,
    tablas: tipo === 'tage' ? historias.map(() => vacia) : [],
    pila: [],
    destinos: [],
  };
}

export const contadorEn = ({ contadores }: Recuerdos, entrada: number): number =>
  contadores[Math.floor(entrada / POR_PAGINA)]?.[entrada % POR_PAGINA] ?? 0;

const conContador = (recuerdos: Recuerdos, entrada: number, valor: number): Recuerdos => {
  const cual = Math.floor(entrada / POR_PAGINA);
  const pagina = recuerdos.contadores[cual] ?? [];
  return {
    ...recuerdos,
    contadores: recuerdos.contadores.with(cual, pagina.with(entrada % POR_PAGINA, valor)),
  };
};

const conEntrada = (
  recuerdos: Recuerdos,
  { tabla, entrada }: Lectura,
  nueva: EntradaConEtiqueta,
): Recuerdos => ({
  ...recuerdos,
  tablas: recuerdos.tablas.with(tabla - 1, (recuerdos.tablas[tabla - 1] ?? []).with(entrada, nueva)),
});

/** Los últimos `cuantos` resultados. */
export const ultimos = (historia: number, cuantos: number): number =>
  cuantos === 32 ? historia >>> 0 : historia & (2 ** cuantos - 1);

/** Dobla los últimos `cuantos` resultados sobre sí mismos con XOR hasta que caben en `ancho` bits. */
export function doblar(historia: number, cuantos: number, ancho: number): number {
  let quedan = ultimos(historia, cuantos);
  let doblada = 0;
  while (quedan !== 0 && ancho > 0) {
    doblada ^= quedan & (2 ** ancho - 1);
    quedan >>>= ancho;
  }
  return doblada;
}

const palabraDe = ({ pc }: Sitio): number => pc >>> 2;

/** La entrada de la tabla de contadores que le toca a un salto. */
export function entradaDe(
  { tipo, contadores, bitsDeHistoria }: ConfiguracionDelPredictor,
  historia: number,
  sitio: Sitio,
): number {
  const mezcla = tipo === 'gshare' ? doblar(historia, bitsDeHistoria, Math.log2(contadores)) : 0;
  return (palabraDe(sitio) ^ mezcla) & (contadores - 1);
}

function leerTabla(
  { entradasPorTabla, bitsDeEtiqueta }: ConfiguracionDelPredictor,
  { historia, tablas }: Recuerdos,
  sitio: Sitio,
  tabla: number,
  longitud: number,
): Lectura {
  const palabra = palabraDe(sitio);
  const ancho = Math.log2(entradasPorTabla);
  const entrada =
    (palabra ^ (palabra >>> ancho) ^ doblar(historia, longitud, ancho)) & (entradasPorTabla - 1);
  const etiqueta =
    (palabra ^
      doblar(historia, longitud, bitsDeEtiqueta) ^
      (doblar(historia, longitud, bitsDeEtiqueta - 1) << 1)) &
    (2 ** bitsDeEtiqueta - 1);
  const guardada = tablas[tabla - 1]?.[entrada] ?? null;
  return { tabla, entrada, etiqueta, contador: guardada?.etiqueta === etiqueta ? guardada.contador : null };
}

/** Lo que dice una lectura: la tabla 0 tiene contadores de 0 a 3, o de un bit, y las demás, de 0 a 7. */
export function dice({ tipo }: ConfiguracionDelPredictor, { tabla, contador }: Lectura): boolean {
  const desde = tabla > 0 ? 4 : tipo === 'un-bit' ? 1 : 2;
  return (contador ?? 0) >= desde;
}

const sinTabla = (
  tomado: boolean,
  destino: number | null,
  quien: 'regla' | 'pila' | 'ultimo-destino' | 'nadie',
): Apuesta => ({
  tomado,
  destino,
  quien,
  lecturas: [],
  decide: null,
  suplente: null,
});

function apostarElDestino({ pila, destinos }: Recuerdos, { pc, clase }: Sitio, destino: number): Apuesta {
  if (clase === 'llamada') return sinTabla(true, destino, 'regla');
  const arriba = clase === 'vuelta' ? pila.at(-1) : undefined;
  if (arriba !== undefined) return sinTabla(true, arriba, 'pila');
  const ultimo = destinos.find((guardado) => guardado.pc === pc);
  return ultimo === undefined
    ? sinTabla(true, null, 'nadie')
    : sinTabla(true, ultimo.destino, 'ultimo-destino');
}

/**
 * Apuesta por un salto antes de saber qué hará. De un salto condicional se conoce el destino, porque va
 * escrito en la instrucción: `destino` no dice si se toma.
 */
export function apostar(
  predictor: ConfiguracionDelPredictor,
  recuerdos: Recuerdos,
  sitio: Sitio,
  destino: number,
): Apuesta {
  if (sitio.clase !== 'condicional') return apostarElDestino(recuerdos, sitio, destino);
  const detras = sitio.pc + 4;
  const conRegla = (tomado: boolean): Apuesta => sinTabla(tomado, tomado ? destino : detras, 'regla');
  switch (predictor.tipo) {
    case 'no-se-toma':
      return conRegla(false);
    case 'se-toma':
      return conRegla(true);
    case 'hacia-atras':
      return conRegla(destino <= sitio.pc);
    case 'un-bit':
    case 'dos-bits':
    case 'gshare':
    case 'tage': {
      const entrada = entradaDe(predictor, recuerdos.historia, sitio);
      const base: Lectura = { tabla: 0, entrada, etiqueta: null, contador: contadorEn(recuerdos, entrada) };
      const conEtiqueta =
        predictor.tipo === 'tage'
          ? predictor.historias.map((longitud, orden) =>
              leerTabla(predictor, recuerdos, sitio, orden + 1, longitud),
            )
          : [];
      const lecturas = [base, ...conEtiqueta];
      const coinciden = lecturas.filter(({ contador }) => contador !== null);
      const decide = coinciden.at(-1) ?? base;
      const tomado = dice(predictor, decide);
      return {
        tomado,
        destino: tomado ? destino : detras,
        quien: 'tabla',
        lecturas,
        decide,
        suplente: coinciden.at(-2) ?? null,
      };
    }
  }
}

/** Si la apuesta acierta: el resultado de un condicional o el destino de los demás. */
export const acierta = ({ tomado, destino }: Apuesta, { clase }: Sitio, salto: Salto): boolean =>
  clase === 'condicional' ? tomado === salto.tomado : destino === salto.destino;

const mover = (valor: number, sube: boolean, maximo: number): number =>
  sube ? Math.min(valor + 1, maximo) : Math.max(valor - 1, 0);

const NADA: Aprendizaje = { contador: null, utilidad: null, estrena: null, sinSitio: [] };

interface Aprendido {
  readonly recuerdos: Recuerdos;
  readonly aprendizaje: Aprendizaje;
}

function aprenderElDestino(
  predictor: ConfiguracionDelPredictor,
  recuerdos: Recuerdos,
  { pc, clase }: Sitio,
  { destino }: Salto,
): Recuerdos {
  const pila =
    clase === 'vuelta'
      ? recuerdos.pila.slice(0, -1)
      : clase === 'indirecto' || predictor.pila === 0
        ? recuerdos.pila
        : [...recuerdos.pila, pc + 4].slice(-predictor.pila);
  if (clase === 'llamada') return { ...recuerdos, pila };
  const destinos = [...recuerdos.destinos.filter((guardado) => guardado.pc !== pc), { pc, destino }]
    .slice(-DESTINOS_GUARDADOS)
    .toSorted((a, b) => a.pc - b.pc);
  return { ...recuerdos, destinos, pila };
}

/** Mueve el contador que ha decidido y, si hacía falta para acertar, su utilidad. */
function corregir(
  predictor: ConfiguracionDelPredictor,
  recuerdos: Recuerdos,
  tomado: boolean,
  decide: Lectura,
  suplente: Lectura | null,
): { readonly recuerdos: Recuerdos; readonly contador: Cambio; readonly utilidad: Cambio | null } {
  const { tabla, entrada } = decide;
  const antes = decide.contador ?? 0;
  if (tabla === 0) {
    const despues = predictor.tipo === 'un-bit' ? Number(tomado) : mover(antes, tomado, 3);
    return {
      recuerdos: conContador(recuerdos, entrada, despues),
      contador: { tabla, entrada, antes, despues },
      utilidad: null,
    };
  }
  const { etiqueta, utilidad } = recuerdos.tablas[tabla - 1]?.[entrada] ?? {
    etiqueta: 0,
    utilidad: 0,
  };
  const contador = mover(antes, tomado, 7);
  const discrepan = suplente !== null && dice(predictor, suplente) !== dice(predictor, decide);
  const nueva = discrepan ? mover(utilidad, dice(predictor, decide) === tomado, 3) : utilidad;
  return {
    recuerdos: conEntrada(recuerdos, decide, { etiqueta, contador, utilidad: nueva }),
    contador: { tabla, entrada, antes, despues: contador },
    utilidad: nueva === utilidad ? null : { tabla, entrada, antes: utilidad, despues: nueva },
  };
}

/** Después de un fallo, TAGE busca sitio para este caso en una tabla con más historia. */
function buscarSitio(
  recuerdos: Recuerdos,
  tomado: boolean,
  candidatas: readonly Lectura[],
): { readonly recuerdos: Recuerdos } & Pick<Aprendizaje, 'estrena' | 'sinSitio'> {
  const guardada = ({ tabla, entrada }: Lectura): EntradaConEtiqueta | null =>
    recuerdos.tablas[tabla - 1]?.[entrada] ?? null;
  const libre = candidatas.find((lectura) => (guardada(lectura)?.utilidad ?? 0) === 0);
  if (libre !== undefined) {
    const contador = tomado ? 4 : 3;
    return {
      recuerdos: conEntrada(recuerdos, libre, { etiqueta: libre.etiqueta ?? 0, contador, utilidad: 0 }),
      estrena: { ...libre, contador, habia: guardada(libre) !== null },
      sinSitio: [],
    };
  }
  let despues = recuerdos;
  for (const lectura of candidatas) {
    const vieja = guardada(lectura);
    if (vieja !== null) despues = conEntrada(despues, lectura, { ...vieja, utilidad: vieja.utilidad - 1 });
  }
  return { recuerdos: despues, estrena: null, sinSitio: candidatas.map(({ tabla }) => tabla) };
}

/** Corrige los recuerdos con el resultado de verdad. */
export function aprender(
  predictor: ConfiguracionDelPredictor,
  recuerdos: Recuerdos,
  sitio: Sitio,
  salto: Salto,
  { lecturas, decide, suplente, tomado }: Apuesta,
): Aprendido {
  if (sitio.clase !== 'condicional')
    return { recuerdos: aprenderElDestino(predictor, recuerdos, sitio, salto), aprendizaje: NADA };
  const historia = ((recuerdos.historia << 1) | Number(salto.tomado)) >>> 0;
  if (decide === null) return { recuerdos: { ...recuerdos, historia }, aprendizaje: NADA };
  const corregido = corregir(predictor, recuerdos, salto.tomado, decide, suplente);
  const candidatas = tomado === salto.tomado ? [] : lecturas.slice(decide.tabla + 1);
  const sitioNuevo = buscarSitio(corregido.recuerdos, salto.tomado, candidatas);
  return {
    recuerdos: { ...sitioNuevo.recuerdos, historia },
    aprendizaje: {
      contador: corregido.contador,
      utilidad: corregido.utilidad,
      estrena: sitioNuevo.estrena,
      sinSitio: sitioNuevo.sinSitio,
    },
  };
}
