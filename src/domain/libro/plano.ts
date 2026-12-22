/**
 * El guion de una lámina que solo tiene montaje y recorridos.
 *
 * Con las piezas y los sólidos se sabe lo que un autor pondría a mano: desde dónde se ve entera cada una, de qué
 * punto cuelga su nombre, cuáles se nombran en la estampa y por dónde pasa cada recorrido. Eso es el plano, que se
 * calcula al construir el libro y viaja en la página. En el navegador solo se le junta el montaje.
 */
import type { Pieza, Recorrido } from '../anatomia/anatomia.ts';
import type { IdPieza } from '../compartido/identificadores.ts';
import { camaraDeEstampa } from '../grabado/geometria.ts';
import { niveles } from '../montaje/montaje.ts';
import type { Pose, Solido, V3 } from '../montaje/montaje.ts';
import type { Plano } from './con-su-montaje.ts';
import { conPasoAdelante, encuadrar, PASO_ADELANTE } from './encuadre.ts';
import type { Hueco } from './encuadre.ts';
import type { MontajeLeido } from '../montaje/contrato.ts';
import { nombresDeLaEstampa, PAPELES } from './estampas.ts';
import type { Tamano } from './estampas.ts';
import { anclasDe, esquinasDe, miradaDe } from './llamadas.ts';
import type { Guion, Parada } from './recorrido.ts';

interface Explicada {
  readonly piezas: readonly Pick<Pieza, 'id' | 'padre' | 'nombre'>[];
  readonly recorridos: readonly Recorrido[];
}

/**
 * Lo que ocupa el dibujo entero. A lo ancho se deja sitio a los lados para los nombres, y por todas partes, para el
 * paso adelante que da la lámina al levantarse.
 */
const ENTERA: Readonly<Record<Tamano, Hueco>> = {
  ancho: { ancho: 0.62, alto: 0.9 },
  estrecho: { ancho: 0.91, alto: 0.78 },
};
/** Lo que ocupa una pieza cuando se va a verla: lo demás es lo que tiene alrededor. */
const PIEZA: Readonly<Record<Tamano, Hueco>> = {
  ancho: { ancho: 0.4, alto: 0.56 },
  estrecho: { ancho: 0.66, alto: 0.5 },
};
/** Lo que ocupa la lámina en el aire, con sus piezas separadas. Cabe en su sitio: así, suelta, no pisa el texto. */
const EN_EL_AIRE: Readonly<Record<Tamano, Hueco>> = {
  ancho: { ancho: 0.92, alto: 0.97 },
  estrecho: { ancho: 0.97, alto: 0.97 },
};
/** Las veces que se acerca la cámara como mucho: a una pieza suelta, y en un caso, donde importa lo de alrededor. */
const VECES = { pieza: 3.3, caso: 2 } as const;
/**
 * O se ve la lámina entera, suelta sobre la página, o se ve de cerca, dentro de su filete. Entre una cosa y otra el
 * dibujo no cabe y se cortaría en el aire: a partir de `desde` se va hasta `hasta`, y si no, se queda entera.
 */
const DE_CERCA = { desde: 1.4, hasta: 2 } as const;
/** Un dibujo apaisado cabe mejor girado en una página estrecha. Se gira si con eso sale al menos así de grande. */
const GIRADO = { grados: -52, desde: 1.3 } as const;
/** Cuántas piezas lleva el hilo, cuántos nombres la estampa y cuántas letras, como mucho, un nombre. */
const EN_EL_HILO = 16;
const NOMBRES: Readonly<Record<Tamano, { readonly cuantos: number; readonly letras: number }>> = {
  ancho: { cuantos: 9, letras: 30 },
  estrecho: { cuantos: 4, letras: 20 },
};

const redondo = (n: number): number => Number(n.toPrecision(5));
const enCorto = ([x, y, z]: V3): V3 => [redondo(x), redondo(y), redondo(z)];
const poseCorta = ({ mira, distancia, grados, altura }: Pose): Pose => ({
  mira: enCorto(mira),
  distancia: redondo(distancia),
  grados: redondo(grados),
  altura: redondo(altura),
});

/** Los sólidos de un nivel y lo que ocupa cada pieza en él, con las piezas en su sitio y separadas. */
interface Piso {
  readonly solidos: readonly Solido[];
  readonly pose: Pose;
  readonly puntos: Readonly<Record<'juntas' | 'separadas', ReadonlyMap<IdPieza, readonly V3[]>>>;
  /** Lo que ocupa todo lo que se dibuja, también lo que no es de ninguna pieza. */
  readonly entero: Readonly<Record<'juntas' | 'separadas', readonly V3[]>>;
}

const todoDe = (solidos: readonly Solido[], despiece: number): readonly V3[] =>
  esquinasDe(solidos, despiece).flatMap(({ puntos }) => puntos);

function porPieza(solidos: readonly Solido[], despiece: number): ReadonlyMap<IdPieza, readonly V3[]> {
  const suyos = new Map<IdPieza, V3[]>();
  for (const { solido, puntos } of esquinasDe(solidos, despiece)) {
    if (solido.pieza === undefined) continue;
    suyos.set(solido.pieza, [...(suyos.get(solido.pieza) ?? []), ...puntos]);
  }
  return suyos;
}

/** Las piezas de una lámina, unas dentro de otras. */
function parentesco(piezas: Explicada['piezas']) {
  const padres = new Map(piezas.map(({ id, padre }) => [id, padre]));
  const ascendientes = (id: IdPieza): readonly IdPieza[] => {
    const camino: IdPieza[] = [];
    for (let uno = padres.get(id); uno !== undefined && uno !== null; uno = padres.get(uno)) {
      if (camino.includes(uno)) break;
      camino.push(uno);
    }
    return camino;
  };
  const deDentro = new Map<IdPieza, IdPieza[]>(piezas.map(({ id }) => [id, []]));
  for (const { id } of piezas) for (const una of ascendientes(id)) deDentro.get(una)?.push(id);
  return { ascendientes, descendientes: (id: IdPieza): readonly IdPieza[] => deDentro.get(id) ?? [] };
}

/** Las que lleva el hilo: de fuera adentro, y dentro de lo mismo, las más grandes. En el orden en que se explican. */
function principales(
  piezas: readonly IdPieza[],
  { hondura, ocupa }: Readonly<Record<'hondura' | 'ocupa', (id: IdPieza) => number>>,
  cuantas: number,
): ReadonlySet<IdPieza> {
  const orden = [...piezas].sort((a, b) => hondura(a) - hondura(b) || ocupa(b) - ocupa(a));
  return new Set(orden.slice(0, cuantas));
}

export function planoDe({ piezas, recorridos }: Explicada, { enReposo, enElPaso }: MontajeLeido): Plano {
  const { ascendientes, descendientes } = parentesco(piezas);
  const pisos = niveles(enReposo).map(({ solidos, pose }): Piso => ({
    solidos,
    pose,
    puntos: { juntas: porPieza(solidos, 0), separadas: porPieza(solidos, 1) },
    entero: { juntas: todoDe(solidos, 0), separadas: todoDe(solidos, 1) },
  }));
  const [fuera] = pisos;
  if (fuera === undefined) throw new Error('Un montaje tiene al menos un nivel');
  const todo = fuera.entero.juntas;
  // Sin nada dibujado no hay qué encuadrar: manda la cámara del montaje.
  const enteraEn = (tamano: Tamano, pose: Pick<Pose, 'grados' | 'altura'>): Pose =>
    encuadrar(todo, pose, PAPELES[tamano], ENTERA[tamano]) ?? fuera.pose;
  const [derecha, girada] = [
    enteraEn('estrecho', fuera.pose),
    enteraEn('estrecho', { ...fuera.pose, grados: GIRADO.grados }),
  ];
  const reposo = {
    ancho: enteraEn('ancho', fuera.pose),
    estrecho: derecha.distancia > girada.distancia * GIRADO.desde ? girada : derecha,
  };

  /** Dónde está dibujada: ella con lo que tiene dentro o, si no lo está, lo primero que la contiene y sí. */
  const dondeEsta = (id: IdPieza, como: 'juntas' | 'separadas') => {
    for (const cual of [id, ...ascendientes(id)]) {
      const suyas = [cual, ...descendientes(cual)];
      for (const [nivel, { puntos }] of pisos.entries()) {
        const propios = puntos[como].get(cual);
        const hallados = propios ?? suyas.flatMap((una) => puntos[como].get(una) ?? []);
        if (hallados.length > 0)
          return { nivel, puntos: hallados, propia: cual === id && propios !== undefined };
      }
    }
    return null;
  };

  /** `entero` es todo lo que se llega a ver sin mover la cámara: en un caso, lo de todos sus pasos. */
  const paradaEn = (
    id: IdPieza,
    como: 'juntas' | 'separadas',
    cerca: number,
    entero?: readonly V3[],
  ): Parada => {
    const despiece = como === 'juntas' ? 0 : 1;
    const hallada = dondeEsta(id, como);
    const piso = pisos[hallada?.nivel ?? 0];
    if (hallada === null || piso === undefined) return { pieza: id, nivel: 0, despiece };
    const poseEn = (tamano: Tamano): Pose => {
      const papel = PAPELES[tamano];
      const enSuPapel = hallada.nivel === 0 ? reposo[tamano] : piso.pose;
      const visto = (hallada.nivel === 0 ? entero : undefined) ?? piso.entero[como];
      const deTodo = encuadrar(visto, enSuPapel, papel, EN_EL_AIRE[tamano]);
      // Si levantada cabe desde donde se ve en el papel, la cámara no se mueve.
      const entera =
        deTodo === null || seVenTodos(visto, conPasoAdelante(enSuPapel), papel)
          ? enSuPapel
          : { ...deTodo, distancia: Math.max(enSuPapel.distancia, deTodo.distancia / (1 - PASO_ADELANTE)) };
      const suya = encuadrar(hallada.puntos, enSuPapel, papel, PIEZA[tamano]) ?? entera;
      const veces = Math.min(enSuPapel.distancia / suya.distancia, cerca);
      if (veces < DE_CERCA.desde) return poseCorta(entera);
      return poseCorta({ ...suya, distancia: enSuPapel.distancia / Math.max(DE_CERCA.hasta, veces) });
    };
    const [pose, poseEstrecha] = [poseEn('ancho'), poseEn('estrecho')];
    const papel = PAPELES.ancho;
    const [ancla] = hallada.propia
      ? anclasDe(
          id,
          piso.solidos,
          despiece,
          miradaDe(camaraDeEstampa(pose, papel.ancho, papel.alto)),
        ).toSorted((a, b) => (a.peor ?? 0) - (b.peor ?? 0))
      : [];
    return {
      pieza: id,
      nivel: hallada.nivel,
      despiece,
      pose,
      poseEstrecha,
      ...(ancla?.lugar === undefined ? {} : { ancla: enCorto(ancla.lugar) }),
      ...(como === 'separadas' && hallada.propia && !(ascendientes(id).length === 0 && piezas[0]?.id === id)
        ? { suelta: Object.fromEntries(descendientes(id).map((una) => [una, 1])) }
        : {}),
    };
  };

  const ocupa = (id: IdPieza): number => {
    const { x, y } = extension(dondeEsta(id, 'juntas')?.puntos ?? [], reposo.ancho);
    return x * y;
  };
  const dibujadas = piezas.filter(({ id }) => dondeEsta(id, 'juntas')?.propia === true).map(({ id }) => id);
  const medidas = new Map(dibujadas.map((id) => [id, ocupa(id)]));
  const comparar = {
    hondura: (id: IdPieza) => ascendientes(id).length,
    ocupa: (id: IdPieza) => medidas.get(id) ?? 0,
  };
  const primera = piezas[0]?.id;
  const delHilo = principales(dibujadas, comparar, EN_EL_HILO);
  const sinNombres = piezas.map(({ id }): Parada => {
    const enElHilo = id === primera || delHilo.has(id) ? {} : { enElHilo: false };
    if (id !== primera) return { ...paradaEn(id, 'separadas', VECES.pieza), ...enElHilo };
    // Se empieza por la lámina entera, tal como está en el papel.
    const { ancla } = paradaEn(id, 'juntas', 1);
    return { pieza: id, nivel: 0, despiece: 0, ...(ancla === undefined ? {} : { ancla }) };
  });

  const enElCaso = new Map(
    recorridos.map(({ id, pasos }) => [
      id,
      [...new Set(pasos.map((_, paso) => enElPaso(id, paso)))].flatMap(({ solidos }) => todoDe(solidos, 0)),
    ]),
  );
  const nombreDe = (id: IdPieza): string => piezas.find((una) => una.id === id)?.nombre ?? '';
  /** Los nombres que caben en una estampa sin tapar nada ni cruzar otra pieza. */
  const nombradasEn = (tamano: Tamano): ReadonlySet<IdPieza> => {
    const { cuantos, letras } = NOMBRES[tamano];
    const cortas = dibujadas.filter((id) => Array.from(nombreDe(id)).length <= letras);
    let elegidas = principales(cortas, comparar, cuantos);
    // Al quitar uno se recolocan los demás, y puede que a otro le toque peor sitio: se mira hasta que quepan todos.
    for (;;) {
      const quedan = elegidas;
      const paradas = sinNombres.map((parada): Parada => ({
        ...parada,
        ...(quedan.has(parada.pieza) ? { enLaEstampa: 'siempre' } : {}),
      }));
      const guion: Guion = {
        reposo: { ancho: poseCorta(reposo.ancho), estrecho: poseCorta(reposo.estrecho) },
        paradas,
        montajeEn: () => enReposo,
        casos: {},
      };
      elegidas = new Set(
        nombresDeLaEstampa(guion, tamano, nombreDe).flatMap(({ pieza, pisa, tapa }) =>
          pisa === 0 && tapa === 0 ? [pieza] : [],
        ),
      );
      if (elegidas.size === quedan.size) return elegidas;
    }
  };
  const [aLoAncho, enEstrecho] = [nombradasEn('ancho'), nombradasEn('estrecho')];
  return {
    reposo: { ancho: poseCorta(reposo.ancho), estrecho: poseCorta(reposo.estrecho) },
    paradas: sinNombres.map((parada): Parada => {
      if (!aLoAncho.has(parada.pieza)) return parada;
      return { ...parada, enLaEstampa: enEstrecho.has(parada.pieza) ? 'siempre' : 'a-lo-ancho' };
    }),
    casos: Object.fromEntries(
      recorridos.map(({ id, pasos }) => [
        id,
        pasos.map(({ pieza }) => {
          const { suelta: _, ...parada } = paradaEn(pieza, 'juntas', VECES.caso, enElCaso.get(id));
          return parada;
        }),
      ]),
    ),
  };
}

function seVenTodos(
  puntos: readonly V3[],
  pose: Pose,
  { ancho, alto }: { readonly ancho: number; readonly alto: number },
): boolean {
  const { proyector } = miradaDe(camaraDeEstampa(pose, ancho, alto));
  return puntos.every((p) => {
    const { x, y, fondo } = proyector(p);
    return fondo > 0 && x >= 0 && x <= ancho && y >= 0 && y <= alto;
  });
}

/** Lo que ocupan unos puntos en el papel, de 0 a 1. */
function extension(puntos: readonly V3[], pose: Pose): { readonly x: number; readonly y: number } {
  const { ancho, alto } = PAPELES.ancho;
  const { proyector } = miradaDe(camaraDeEstampa(pose, ancho, alto));
  const vistos = puntos.map(proyector);
  const largo = (de: readonly number[]): number => (de.length === 0 ? 0 : Math.max(...de) - Math.min(...de));
  return { x: largo(vistos.map(({ x }) => x)) / ancho, y: largo(vistos.map(({ y }) => y)) / alto };
}
