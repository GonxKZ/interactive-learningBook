/**
 * Texto que no se ve entero: cortado por un contenedor que recorta, salido del recuadro que lo
 * contiene, acortado con puntos suspensivos o fuera de la ventana sin forma de llegar a él.
 *
 * Lo que queda oculto del todo no se avisa: así se esconden a propósito los cajones cerrados, las
 * diapositivas que no tocan o el enlace para saltar al contenido. Un texto a medias casi nunca es
 * intencionado, y eso incluye el párrafo del que se ven las primeras líneas y las demás no: las líneas
 * escondidas del todo (`escondidos`) cuentan si otra del mismo bloque asoma por el mismo contenedor.
 */
import { interseccion, sobresale, union } from '../caja.ts';
import type { Caja, Exceso } from '../caja.ts';
import type { Defecto } from '../defectos.ts';
import { cifra, fragmento } from '../formato.ts';
import type { Instantanea, TrozoDeTexto } from '../instantanea.ts';
import { agrupar, implicado, lados, nombre, peorExceso } from './comun.ts';

/** Píxeles que puede sobresalir la tinta sin que se note: el antialiasing de la letra. */
const TOLERANCIA = 1;

/** Lo que hace falta de una línea de texto para decir por dónde se sale. */
type Linea = Pick<TrozoDeTexto, 'elemento' | 'texto' | 'tinta'>;

interface Salida {
  readonly trozo: Linea;
  readonly exceso: Exceso;
}

/**
 * Lo que sobresale de una zona la parte del texto que se ve, si toca la zona y sobresale más de la
 * tolerancia. Lo que un contenedor recorta no se sale de ningún sitio: está cortado, y de eso se avisa
 * aparte.
 */
function salida(trozo: TrozoDeTexto, zona: Caja): Salida | null {
  if (trozo.visible === null || interseccion(trozo.visible, zona) === null) return null;
  const exceso = sobresale(trozo.visible, zona);
  return lados(exceso, TOLERANCIA) === null ? null : { trozo, exceso };
}

function defectosDeSalidas(
  instantanea: Instantanea,
  salidas: readonly (Salida & { readonly de: number | null; readonly zona: Caja })[],
  clase: 'recorte' | 'fuera-de-caja' | 'fuera-de-ventana',
  frase: (texto: string, de: number | null) => string,
): readonly Defecto[] {
  return agrupar(salidas, ({ trozo, de }) => `${trozo.elemento}:${de ?? ''}`).flatMap((grupo) => {
    const [primera] = grupo;
    if (primera === undefined) return [];
    const exceso = lados(peorExceso(grupo.map(({ exceso: e }) => e)), TOLERANCIA) ?? '';
    const texto = `«${fragmento(primera.trozo.texto)}»`;
    const tinta = union(grupo.map(({ trozo }) => trozo.tinta));
    return [
      {
        clase,
        mensaje: `${frase(texto, primera.de)}: ${exceso}`,
        implicados: [
          implicado(instantanea, primera.trozo.elemento, tinta),
          // Del que corta se señala su caja: la zona que deja ver puede no tener límite en un sentido.
          ...(primera.de === null ? [] : [implicado(instantanea, primera.de)]),
        ],
      },
    ];
  });
}

/** La zona de la ventana en coordenadas del documento, para lo que se mueve con ella. */
function ventanaEnDocumento(instantanea: Instantanea): Caja {
  const { ventana, desplazamiento } = instantanea;
  return { x: desplazamiento.x, y: desplazamiento.y, ancho: ventana.ancho, alto: ventana.alto };
}

/**
 * Hasta dónde se puede llegar desplazando la página. Lo que va con la ventana no se mueve, así que
 * tiene que caber en ella. Lo demás tiene que caber en el documento: a la derecha solo se llega si la
 * página se desplaza de lado (y de eso ya avisa el desborde).
 */
function alcanzable(instantanea: Instantanea, trozo: TrozoDeTexto): Caja {
  if (trozo.fijo) return ventanaEnDocumento(instantanea);
  const { ventana, documento } = instantanea;
  return {
    x: 0,
    y: 0,
    ancho: Math.max(ventana.ancho, documento.ancho),
    alto: Math.max(ventana.alto, documento.alto),
  };
}

export function recortes(instantanea: Instantanea): readonly Defecto[] {
  const { textos } = instantanea;

  // Cada línea medida se ve al menos en parte: asoma por todos los contenedores que la recortan.
  const asoman = new Set(
    textos.flatMap(({ grupo, recortes: r }) => r.map(({ elemento }) => `${grupo}:${elemento}`)),
  );
  const cortados = [
    ...textos.flatMap((trozo) =>
      trozo.recortes.flatMap(({ elemento, caja, llega = trozo.tinta }) => {
        const exceso = sobresale(llega, caja);
        return lados(exceso, TOLERANCIA) === null ? [] : [{ trozo, exceso, de: elemento, zona: caja }];
      }),
    ),
    ...instantanea.escondidos.flatMap((escondido) => {
      const { grupo, por } = escondido;
      const exceso = sobresale(escondido.tinta, por.caja);
      return asoman.has(`${grupo}:${por.elemento}`) && lados(exceso, TOLERANCIA) !== null
        ? [{ trozo: escondido, exceso, de: por.elemento, zona: por.caja }]
        : [];
    }),
  ];

  const salidosDeSuCaja = textos.flatMap((trozo) => {
    if (trozo.contenedor === null) return [];
    const zona = instantanea.elementos[trozo.contenedor]?.caja;
    const s = zona === undefined ? null : salida(trozo, zona);
    return s === null || zona === undefined ? [] : [{ ...s, de: trozo.contenedor, zona }];
  });

  const fueraDeVentana = textos.flatMap((trozo) => {
    if (trozo.enDesplazable) return [];
    const zona = alcanzable(instantanea, trozo);
    const s = salida(trozo, zona);
    return s === null ? [] : [{ ...s, de: null, zona }];
  });

  const elipsis: readonly Defecto[] = instantanea.elipsis.map(({ elemento, oculto }) => ({
    clase: 'elipsis',
    mensaje: `${nombre(instantanea, elemento)} se acorta con puntos suspensivos: faltan ${cifra(oculto)} px de texto`,
    implicados: [implicado(instantanea, elemento)],
  }));

  return [
    ...defectosDeSalidas(
      instantanea,
      cortados,
      'recorte',
      (texto, de) => `${texto} queda cortado por ${de === null ? '?' : nombre(instantanea, de)}`,
    ),
    ...defectosDeSalidas(
      instantanea,
      salidosDeSuCaja,
      'fuera-de-caja',
      (texto, de) => `${texto} se sale de ${de === null ? '?' : nombre(instantanea, de)}`,
    ),
    ...defectosDeSalidas(
      instantanea,
      fueraDeVentana,
      'fuera-de-ventana',
      (texto) => `${texto} se sale de la ventana`,
    ),
    ...elipsis,
  ];
}
