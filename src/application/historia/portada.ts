/**
 * La portada dibuja el corte con HTML y CSS, sin JavaScript. Cambia de disposición según el ancho de
 * su marco: con sitio de sobra, dos hitos de una fila pueden estar a un año y caben en menos filas;
 * en una pantalla estrecha hacen falta más años entre ellos y más filas. Este modelo dice desde qué
 * ancho del marco se usa cada disposición, en qué fila va cada hito en cada una y desde qué ancho se
 * ve cada rótulo y cada año del eje sin pisar nada.
 *
 * Todas las longitudes van en rem, también los anchos del marco desde los que cambia algo, para que
 * el dibujo crezca entero con la letra que elija quien lee. El componente traduce cada umbral a una
 * consulta de contenedor.
 */
import type { IdCapitulo, IdHito, NumeroDeVolumen } from '#dominio/compartido/identificadores.ts';
import type { Intervalo } from '#dominio/hipergrafo/hipergrafo.ts';
import { colocarRotulos } from '#dominio/hipergrafo/rotulos.ts';
import { ordenDeRotulos, prepararCorte, rotularCorte } from './corte.ts';
import type { EntradaDelCorte, VistaDelCorte } from './corte.ts';

export interface Disposicion {
  /** Años que separan, como poco, dos hitos de una misma fila. */
  readonly separacion: number;
  /** Ancho de la columna con los nombres de los estratos. */
  readonly nombres: number;
}

/** Longitudes en rem, salvo que se diga otra cosa. */
export interface MedidasDelCorte {
  /** De la que pide un marco más ancho a la que pide uno más estrecho. */
  readonly disposiciones: readonly Disposicion[];
  /** Espacio del plano antes del primer año y después del último. */
  readonly margen: number;
  /** De las marcas de los hitos. */
  readonly radio: number;
  /** Lo menos que queda entre dos marcas de una misma fila. */
  readonly hueco: number;
  /** Tamaño de la letra de los rótulos y del eje. */
  readonly letra: number;
  /** Relleno a cada lado del texto de un rótulo, en em. */
  readonly relleno: number;
  /** Del centro de la marca al borde del rótulo que mira hacia ella. Negativa, el rótulo la cubre un poco. */
  readonly separacion: number;
  /** Lo menos que queda entre dos rótulos de una fila, o entre dos años del eje. */
  readonly holgura: number;
  /** Los anchos del marco desde los que cambia algo se redondean hacia arriba a múltiplos de este. */
  readonly paso: number;
}

/** Lo que mide un texto en la letra de los rótulos, en em. */
export type Medir = (texto: string) => number;

export interface TramoDelMarco {
  readonly desde: number;
  /** `null` en la primera disposición, que sirve para cualquier marco más ancho. */
  readonly hasta: number | null;
}

export interface RotuloDelModelo {
  readonly texto: string;
  readonly ancho: number;
  /** Por disposición: del centro de la marca al borde izquierdo del rótulo. */
  readonly desplazamientos: readonly number[];
  /**
   * Por disposición: desde qué ancho del marco se ve; `null` si en esa disposición no se ve. En la
   * última, 0 quiere decir que se ve también cuando el marco es tan estrecho que se desplaza.
   */
  readonly desde: readonly (number | null)[];
}

export interface HitoDelModelo {
  readonly id: IdHito;
  readonly anio: number;
  /** Del primer año de la historia, 0, al último, 1. */
  readonly x: number;
  readonly estrato: NumeroDeVolumen;
  readonly capitulo: IdCapitulo | null;
  /** Por disposición, contando desde abajo dentro de su estrato. */
  readonly filas: readonly number[];
  readonly rotulo: RotuloDelModelo;
}

export interface EstratoDelModelo {
  readonly volumen: NumeroDeVolumen;
  readonly romano: string;
  readonly nombre: string;
  readonly titulo: string | null;
  /** Por disposición. */
  readonly filas: readonly number[];
}

/** Un hilo que une dos hitos seguidos de una fila. */
export interface VetaDelModelo {
  readonly disposicion: number;
  readonly desde: IdHito;
  readonly hacia: IdHito;
  readonly estrato: NumeroDeVolumen;
  readonly fila: number;
  readonly inicio: number;
  readonly fin: number;
}

export interface AnioDelEje {
  readonly anio: number;
  readonly x: number;
  readonly ancho: number;
  /** Como en los rótulos. */
  readonly desde: readonly (number | null)[];
}

export interface ModeloDelCorte {
  readonly anios: Intervalo;
  /** Por disposición: los anchos del marco en que se usa. */
  readonly tramos: readonly TramoDelMarco[];
  /** Por debajo de este ancho el plano deja de encoger y el marco se desplaza. */
  readonly planoMinimo: number;
  /** De abajo arriba. */
  readonly estratos: readonly EstratoDelModelo[];
  /** En el orden de la historia. */
  readonly hitos: readonly HitoDelModelo[];
  readonly vetas: readonly VetaDelModelo[];
  readonly eje: readonly AnioDelEje[];
  readonly avisos: readonly string[];
}

const ROMANOS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'] as const;

/**
 * Las décadas en el orden en que piden sitio en el eje: la del centro, las de los extremos y después
 * la del medio de cada hueco que quede, para que a cualquier ancho se vean repartidas.
 */
export function ordenDelEje(decadas: readonly number[]): readonly number[] {
  const ultimo = decadas.length - 1;
  if (ultimo < 0) return [];
  const elegidos = [Math.floor(ultimo / 2)];
  for (const extremo of [0, ultimo]) if (!elegidos.includes(extremo)) elegidos.push(extremo);
  for (;;) {
    const ordenados = [...elegidos].sort((a, b) => a - b);
    const medios: number[] = [];
    for (let i = 1; i < ordenados.length; i += 1) {
      const a = ordenados[i - 1] ?? 0;
      const b = ordenados[i] ?? 0;
      if (b - a >= 2) medios.push(Math.floor((a + b) / 2));
    }
    if (medios.length === 0) break;
    elegidos.push(...medios);
  }
  return elegidos.map((indice) => decadas[indice] ?? 0);
}

/** El primer hito de cada estrato: donde empieza esa capa de la máquina. */
function primerosDeCadaEstrato(vista: VistaDelCorte): ReadonlySet<string> {
  const primeros = new Map<NumeroDeVolumen, IdHito>();
  for (const { id, estrato } of vista.hitos) if (!primeros.has(estrato)) primeros.set(estrato, id);
  return new Set(primeros.values());
}

export function modeloDelCorte(
  entrada: EntradaDelCorte,
  textos: ReadonlyMap<IdHito, string>,
  medir: Medir,
  medidas: MedidasDelCorte,
): ModeloDelCorte {
  const { disposiciones, margen, paso } = medidas;
  if (disposiciones.length === 0) throw new RangeError('Hace falta al menos una disposición');
  const haciaArriba = (valor: number): number => Math.ceil(valor / paso) * paso;

  const vistas = disposiciones.map(({ separacion }) => prepararCorte(entrada, { separacion }));
  const [base] = vistas;
  if (base === undefined) throw new RangeError('Hace falta al menos una disposición');
  const { desde: primero, hasta: ultimo } = base.anios;
  const lapso = ultimo - primero;
  const enX = (anio: number): number => (lapso === 0 ? 0 : (anio - primero) / lapso);

  // Cada disposición empieza en el marco que deja sus marcas separadas por el hueco.
  const inicios = disposiciones.map(({ separacion, nombres }) =>
    haciaArriba(((2 * medidas.radio + medidas.hueco) / separacion) * lapso + 2 * margen + nombres),
  );
  inicios.forEach((inicio, indice) => {
    const siguiente = inicios[indice + 1];
    if (siguiente !== undefined && siguiente >= inicio) {
      throw new RangeError(
        `La disposición ${indice + 1} pide un marco de ${inicio} rem y la ${indice + 2}, de ${siguiente}: tienen que ir de la que pide más a la que pide menos`,
      );
    }
  });
  const tramos = inicios.map((desde, indice) => ({ desde, hasta: inicios[indice - 1] ?? null }));
  const ultima = tramos.length - 1;
  const planoMinimo = (inicios[ultima] ?? 0) - (disposiciones[ultima]?.nombres ?? 0);

  /** Desde qué ancho del marco se ve, en la disposición `indice`, algo que pide un acercamiento k. */
  const umbral = (k: number, indice: number): number | null => {
    const tramo = tramos[indice];
    const nombres = disposiciones[indice]?.nombres ?? 0;
    if (tramo === undefined || !Number.isFinite(k)) return null;
    const marco = haciaArriba(k * lapso + 2 * margen + nombres);
    if (tramo.hasta !== null && marco >= tramo.hasta) return null;
    if (marco > tramo.desde) return marco;
    return indice === ultima ? 0 : tramo.desde;
  };

  const anchos = new Map<IdHito, number>();
  for (const { id } of base.hitos) {
    const texto = textos.get(id);
    if (texto === undefined) throw new RangeError(`Falta el rótulo de ${id}`);
    anchos.set(id, (medir(texto) + 2 * medidas.relleno) * medidas.letra);
  }
  const colocados = vistas.map((vista) =>
    rotularCorte(vista, anchos, ordenDeRotulos(vista, primerosDeCadaEstrato(vista)), {
      separacion: medidas.separacion,
      holgura: medidas.holgura,
      margenIzquierdo: margen,
      margenDerecho: margen,
      radioDeMarca: null,
    }),
  );
  const filasDe = vistas.map((vista) => new Map(vista.hitos.map(({ id, fila }) => [id, fila])));

  const hitos = base.hitos.map(({ id, anio, estrato, capitulo }) => {
    const ancho = anchos.get(id) ?? 0;
    return {
      id,
      anio,
      x: enX(anio),
      estrato,
      capitulo,
      filas: filasDe.map((filas) => filas.get(id) ?? 0),
      rotulo: {
        texto: textos.get(id) ?? '',
        ancho,
        desplazamientos: colocados.map((porHito) =>
          porHito.get(id)?.lado === 'izquierda' ? -medidas.separacion - ancho : medidas.separacion,
        ),
        desde: colocados.map((porHito, indice) => umbral(porHito.get(id)?.desde ?? Infinity, indice)),
      },
    };
  });

  const decadas: number[] = [];
  for (let anio = Math.ceil(primero / 10) * 10; anio <= ultimo; anio += 10) decadas.push(anio);
  const ejes = disposiciones.map(() =>
    colocarRotulos(
      ordenDelEje(decadas).map((anio) => {
        const mitad = (medir(String(anio)) * medidas.letra) / 2;
        return {
          id: String(anio),
          carril: 'eje',
          candidatos: [
            {
              lado: 'derecha' as const,
              caja: { izquierda: { anio, desfase: -mitad }, derecha: { anio, desfase: mitad } },
            },
          ],
        };
      }),
      [],
      { izquierda: { anio: primero, desfase: -margen }, derecha: { anio: ultimo, desfase: margen } },
      medidas.holgura,
    ),
  );
  const eje = decadas.map((anio) => ({
    anio,
    x: enX(anio),
    ancho: medir(String(anio)) * medidas.letra,
    desde: ejes.map((colocadas, indice) =>
      umbral(colocadas.find(({ id }) => id === String(anio))?.desde ?? Infinity, indice),
    ),
  }));

  const enLaHistoria = new Map(base.hitos.map(({ id, anio }) => [id, anio]));
  return {
    anios: base.anios,
    tramos,
    planoMinimo,
    estratos: base.estratos.map(({ volumen, nombre, titulo }) => ({
      volumen,
      romano: ROMANOS[volumen - 1] ?? String(volumen),
      nombre,
      titulo,
      filas: vistas.map((vista) => vista.estratos.find((estrato) => estrato.volumen === volumen)?.filas ?? 1),
    })),
    hitos,
    vetas: vistas.flatMap((vista, disposicion) =>
      vista.hilos.map(({ desde, hacia, estrato, fila }) => ({
        disposicion,
        desde,
        hacia,
        estrato,
        fila,
        inicio: enX(enLaHistoria.get(desde) ?? primero),
        fin: enX(enLaHistoria.get(hacia) ?? primero),
      })),
    ),
    eje,
    avisos: base.avisos,
  };
}
