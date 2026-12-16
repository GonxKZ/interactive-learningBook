/**
 * El corte de la historia tal como lo dibujan la portada y la línea temporal: los ocho estratos con
 * sus nombres, cada hito en su sitio con el capítulo que lo cuenta, los hilos, las eras y, para un
 * tamaño de letra dado, desde qué acercamiento se ve el rótulo de cada hito.
 */
import type {
  IdArista,
  IdCapitulo,
  IdCarpeta,
  IdHito,
  NumeroDeVolumen,
} from '#dominio/compartido/identificadores.ts';
import type { PlanDeVolumen } from '#dominio/curriculo/capitulo.ts';
import { indexarHistoria } from '#dominio/hipergrafo/consultas.ts';
import { cortar } from '#dominio/hipergrafo/corte.ts';
import type { Hipergrafo, Hito, Intervalo } from '#dominio/hipergrafo/hipergrafo.ts';
import { colocarRotulos } from '#dominio/hipergrafo/rotulos.ts';
import type { Caja, Obstaculo, Rotulo, RotuloColocado } from '#dominio/hipergrafo/rotulos.ts';
import type { Volumen } from './volumenes.ts';

export interface EntradaDelCorte {
  readonly hipergrafo: Hipergrafo;
  /** Los volúmenes del libro con sus carpetas: VOLUMENES_DEL_LIBRO. */
  readonly volumenes: readonly Volumen[];
  /** Los planes que ya existen. Pueden faltar volúmenes. */
  readonly plan: readonly PlanDeVolumen[];
}

export interface EstratoDeLaVista {
  readonly volumen: NumeroDeVolumen;
  /** Una palabra: la capa de la máquina de la que trata el volumen. */
  readonly nombre: string;
  /** El título largo que le da su plan, si el plan ya está. */
  readonly titulo: string | null;
  readonly filas: number;
}

export interface HitoDeLaVista {
  readonly id: IdHito;
  readonly anio: number;
  readonly titulo: string;
  readonly estrato: NumeroDeVolumen;
  readonly fila: number;
  /** El capítulo que lo cuenta, si el plan ya se lo ha dado a alguno. */
  readonly capitulo: IdCapitulo | null;
  /** Cuántos vínculos lo unen con otros hitos. */
  readonly grado: number;
}

export interface HiloDeLaVista {
  readonly arista: IdArista;
  readonly desde: IdHito;
  readonly hacia: IdHito;
  readonly estrato: NumeroDeVolumen;
  readonly fila: number;
}

export interface Era {
  readonly desde: number;
  readonly hasta: number;
  readonly nombre: string;
}

export interface VistaDelCorte {
  readonly anios: Intervalo;
  /** De abajo arriba: del volumen I al VIII. */
  readonly estratos: readonly EstratoDeLaVista[];
  /** En el orden de la historia. */
  readonly hitos: readonly HitoDeLaVista[];
  readonly hilos: readonly HiloDeLaVista[];
  readonly eras: readonly Era[];
  /** Incoherencias de los datos que no impiden dibujar, para que alguien las corrija. */
  readonly avisos: readonly string[];
}

const ROMANOS: Readonly<Record<NumeroDeVolumen, string>> = {
  1: 'I',
  2: 'II',
  3: 'III',
  4: 'IV',
  5: 'V',
  6: 'VI',
  7: 'VII',
  8: 'VIII',
};

interface Narrador {
  readonly volumen: NumeroDeVolumen;
  readonly capitulo: IdCapitulo;
}

/** El capítulo que cuenta cada hito. El plan da a cada hito un solo capítulo responsable. */
function narradores(plan: readonly PlanDeVolumen[]): ReadonlyMap<string, Narrador> {
  const narrador = new Map<string, Narrador>();
  for (const { numero: volumen, capitulos } of plan) {
    for (const { id: capitulo, hitos } of capitulos) {
      for (const hito of hitos) {
        const anterior = narrador.get(hito);
        if (anterior !== undefined) {
          throw new RangeError(
            `El hito ${hito} lo cuentan dos capítulos: ${anterior.capitulo} y ${capitulo}`,
          );
        }
        narrador.set(hito, { volumen, capitulo });
      }
    }
  }
  return narrador;
}

/**
 * El estrato de un hito es el volumen del capítulo que lo cuenta. Mientras el plan no lo asigne a
 * ninguno, el de su primera carpeta que pertenezca a un volumen.
 */
export function estratoDeHito(
  volumenes: readonly Volumen[],
  plan: readonly PlanDeVolumen[],
): (hito: Hito) => NumeroDeVolumen {
  const narrador = narradores(plan);
  const porCarpeta = new Map<IdCarpeta, NumeroDeVolumen>();
  for (const { numero, carpetas } of volumenes) {
    for (const carpeta of carpetas) if (!porCarpeta.has(carpeta)) porCarpeta.set(carpeta, numero);
  }
  return (hito) => {
    const contado = narrador.get(hito.id);
    if (contado !== undefined) return contado.volumen;
    for (const carpeta of hito.carpetas) {
      const volumen = porCarpeta.get(carpeta);
      if (volumen !== undefined) return volumen;
    }
    throw new RangeError(
      `El hito ${hito.id} no lo cuenta ningún capítulo y ninguna de sus carpetas es de un volumen`,
    );
  };
}

/** Cada plan tiene que llamar a su volumen como el libro y cubrir las mismas carpetas. */
function comprobarPlan(volumenes: readonly Volumen[], plan: readonly PlanDeVolumen[]): void {
  const porNumero = new Map(volumenes.map((volumen) => [volumen.numero, volumen]));
  for (const { numero, nombre, carpetas } of plan) {
    const volumen = porNumero.get(numero);
    if (volumen === undefined) {
      throw new RangeError(`El plan del volumen ${numero} no es de ninguno de los volúmenes del libro`);
    }
    if (nombre !== volumen.nombre) {
      throw new RangeError(
        `El plan del volumen ${numero} lo llama «${nombre}» y el libro, «${volumen.nombre}»`,
      );
    }
    const iguales =
      carpetas.length === volumen.carpetas.length &&
      carpetas.every((carpeta) => volumen.carpetas.includes(carpeta));
    if (!iguales) {
      throw new RangeError(
        `El plan del volumen ${numero} cubre ${carpetas.join(', ')} y el libro le da ${volumen.carpetas.join(', ')}`,
      );
    }
  }
}

/** «1936-1956: Cimientos teóricos y máquina almacenada». */
const FORMA_DE_ERA = /^(\d{4})-(\d{4}): (\S.*)$/u;

export function erasDe(hitos: readonly Hito[]): {
  readonly eras: readonly Era[];
  readonly avisos: readonly string[];
} {
  const porTexto = new Map<string, Era>();
  const avisos: string[] = [];
  for (const { id, anio, era: texto } of hitos) {
    const partes = FORMA_DE_ERA.exec(texto);
    if (partes === null) {
      throw new RangeError(`La era «${texto}» de ${id} no tiene la forma «1936-1956: Nombre»`);
    }
    const [, desde = '', hasta = '', nombre = ''] = partes;
    const era: Era = { desde: Number(desde), hasta: Number(hasta), nombre };
    if (era.hasta < era.desde) throw new RangeError(`La era «${texto}» de ${id} acaba antes de empezar`);
    if (anio < era.desde || anio > era.hasta) {
      avisos.push(`El hito ${id} es de ${anio} y su era va de ${era.desde} a ${era.hasta}`);
    }
    porTexto.set(texto, era);
  }
  const eras = [...porTexto.values()].sort((a, b) => a.desde - b.desde);
  eras.forEach((era, indice) => {
    const siguiente = eras[indice + 1];
    if (siguiente !== undefined && siguiente.desde <= era.hasta) {
      throw new RangeError(
        `Las eras «${era.nombre}» (${era.desde}-${era.hasta}) y «${siguiente.nombre}» (${siguiente.desde}-${siguiente.hasta}) se pisan`,
      );
    }
  });
  return { eras, avisos };
}

export function prepararCorte(
  { hipergrafo, volumenes, plan }: EntradaDelCorte,
  opciones: { readonly separacion: number },
): VistaDelCorte {
  const historia = indexarHistoria(hipergrafo);
  const [primero] = historia.hitos;
  const ultimo = historia.hitos.at(-1);
  if (primero === undefined || ultimo === undefined)
    throw new RangeError('No hay hitos con los que hacer el corte');

  comprobarPlan(volumenes, plan);
  const corte = cortar(historia, estratoDeHito(volumenes, plan), { separacion: opciones.separacion });
  const narrador = narradores(plan);
  const nombres = new Map(volumenes.map(({ numero, nombre }) => [numero, nombre]));
  const titulos = new Map(plan.map(({ numero, titulo }) => [numero, titulo]));
  const { eras, avisos } = erasDe(historia.hitos);

  return {
    anios: { desde: primero.anio, hasta: ultimo.anio },
    estratos: corte.estratos.map(({ volumen, filas }) => {
      const nombre = nombres.get(volumen) ?? `Volumen ${ROMANOS[volumen]}`;
      return { volumen, nombre, titulo: titulos.get(volumen) ?? null, filas };
    }),
    hitos: corte.ubicaciones.map(({ hito, estrato, fila }) => ({
      id: hito.id,
      anio: hito.anio,
      titulo: hito.titulo,
      estrato,
      fila,
      capitulo: narrador.get(hito.id)?.capitulo ?? null,
      grado: historia.salen(hito.id).length + historia.llegan(hito.id).length,
    })),
    hilos: corte.hilos.map(({ vinculo, estrato, fila }) => ({
      arista: vinculo.arista.id,
      desde: vinculo.desde.id,
      hacia: vinculo.hacia.id,
      estrato,
      fila,
    })),
    eras,
    avisos,
  };
}

/**
 * En qué orden eligen sitio los rótulos: primero los destacados, después los hitos más unidos con
 * otros y, a igualdad, los más antiguos.
 */
export function ordenDeRotulos(vista: VistaDelCorte, destacados: ReadonlySet<string>): readonly IdHito[] {
  return vista.hitos
    .map((hito, posicion) => ({ hito, posicion }))
    .sort(
      (a, b) =>
        Number(destacados.has(b.hito.id)) - Number(destacados.has(a.hito.id)) ||
        b.hito.grado - a.hito.grado ||
        a.posicion - b.posicion,
    )
    .map(({ hito }) => hito.id);
}

/** Medidas del dibujo, en las mismas unidades que los anchos de los rótulos. */
export interface MedidasDeRotulos {
  /** Del centro de la marca al principio de su rótulo. */
  readonly separacion: number;
  /** Espacio mínimo entre dos rótulos, o entre un rótulo y una marca. */
  readonly holgura: number;
  /** Cuánto puede salirse un rótulo por delante del primer año y por detrás del último. */
  readonly margenIzquierdo: number;
  readonly margenDerecho: number;
  /** Si no es `null`, los rótulos no pasan por encima de las marcas de su fila, que miden esto de radio. */
  readonly radioDeMarca: number | null;
}

/**
 * Desde qué acercamiento (unidades por año) se ve el rótulo de cada hito de `orden`; los demás no
 * llevan rótulo. Van a la derecha de su marca o, si ahí no caben, a la izquierda. Cada fila de cada
 * estrato es un carril aparte: quien dibuja tiene que dar a cada fila la altura de un rótulo.
 */
export function rotularCorte(
  vista: VistaDelCorte,
  anchos: ReadonlyMap<string, number>,
  orden: readonly string[],
  medidas: MedidasDeRotulos,
): ReadonlyMap<string, RotuloColocado> {
  const porId = new Map<string, HitoDeLaVista>(vista.hitos.map((hito) => [hito.id, hito]));
  const carril = ({ estrato, fila }: HitoDeLaVista): string => `${estrato}·${fila}`;
  const { separacion, radioDeMarca } = medidas;
  if (radioDeMarca !== null && separacion < radioDeMarca + medidas.holgura) {
    throw new RangeError(
      `El rótulo empieza a ${separacion} del centro de su marca y necesita al menos ${radioDeMarca + medidas.holgura}: el radio más la holgura`,
    );
  }

  const vistos = new Set<string>();
  const rotulos = orden.map((id): Rotulo => {
    if (vistos.has(id)) throw new RangeError(`${id} aparece dos veces en el orden de los rótulos`);
    vistos.add(id);
    const hito = porId.get(id);
    if (hito === undefined) throw new RangeError(`${id} no es un hito del corte`);
    const ancho = anchos.get(id);
    if (ancho === undefined) throw new RangeError(`Falta el ancho del rótulo de ${id}`);
    const en = (desde: number, hasta: number): Caja => ({
      izquierda: { anio: hito.anio, desfase: desde },
      derecha: { anio: hito.anio, desfase: hasta },
    });
    return {
      id,
      carril: carril(hito),
      candidatos: [
        { lado: 'derecha', caja: en(separacion, separacion + ancho) },
        { lado: 'izquierda', caja: en(-separacion - ancho, -separacion) },
      ],
    };
  });
  const marcas: readonly Obstaculo[] =
    radioDeMarca === null
      ? []
      : vista.hitos.map((hito) => ({
          carril: carril(hito),
          caja: {
            izquierda: { anio: hito.anio, desfase: -radioDeMarca },
            derecha: { anio: hito.anio, desfase: radioDeMarca },
          },
        }));
  const limites = {
    izquierda: { anio: vista.anios.desde, desfase: -medidas.margenIzquierdo },
    derecha: { anio: vista.anios.hasta, desfase: medidas.margenDerecho },
  };
  return new Map(
    colocarRotulos(rotulos, marcas, limites, medidas.holgura).map((rotulo) => [rotulo.id, rotulo]),
  );
}
