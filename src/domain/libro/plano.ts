/**
 * El guion de una lámina que solo tiene montaje y recorridos.
 *
 * Con las piezas y los sólidos se sabe lo que un autor pondría a mano: desde dónde se ve entera cada una, de qué
 * punto cuelga su nombre, cuáles se nombran en la estampa y por dónde pasa cada recorrido. Eso es el plano, que se
 * calcula al construir el libro y viaja en la página. En el navegador solo se le junta el montaje.
 */
import type { Pieza, Recorrido } from '../anatomia/anatomia.ts';
import type { Relacion } from '../anatomia/relacion.ts';
import type { IdPieza } from '../compartido/identificadores.ts';
import { camaraDeEstampa } from '../grabado/geometria.ts';
import { niveles } from '../montaje/montaje.ts';
import type { Montaje, Pose, Solido, V3 } from '../montaje/montaje.ts';
import type { Plano } from './con-su-montaje.ts';
import { topesDe } from './crecer.ts';
import { conPasoAdelante, encuadrar, PASO_ADELANTE } from './encuadre.ts';
import type { Hueco } from './encuadre.ts';
import type { MontajeLeido } from '../montaje/contrato.ts';
import { nombradorDe, PAPELES } from './estampas.ts';
import type { Tamano } from './estampas.ts';
import { esquinasDelLetrero, laMasPequena, LEGIBLE, letrerosDe, letrerosDePieza } from './legible.ts';
import type { Acercarse, Letrero } from './legible.ts';
import { anclasDe, esquinasDe, miradaDe } from './llamadas.ts';
import type { Ancla, Mirada } from './llamadas.ts';
import type { Parada } from './recorrido.ts';
import { seguirLeyendo } from './seguir.ts';
import type { Camara, EnElPaso } from './seguir.ts';

interface Explicada {
  readonly piezas: readonly Pick<Pieza, 'id' | 'padre' | 'nombre'>[];
  readonly recorridos: readonly Recorrido[];
  readonly relaciones?: readonly Pick<Relacion, 'desde' | 'hacia'>[];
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
/** Lo que ocupa, de cerca, lo que se está leyendo: casi todo el papel, sin tocar el borde. */
const PARA_LEER: Hueco = { ancho: 0.945, alto: 0.94 };
/** Lo menos que mide en la pantalla un punto de cada estampa: un libro abierto pequeño y un teléfono de 320 píxeles. */
const LO_MENOS: Readonly<Record<Tamano, number>> = { ancho: 0.69, estrecho: 0.65 };
/** Si de lado no se lee, la cámara se asoma por encima: así la letra de una pieza tumbada se ve menos aplastada. */
const DESDE_ARRIBA = [45, 55, 65, 75] as const;
/** Las veces que se acerca la cámara como mucho: a una pieza suelta, y en un caso, donde importa lo de alrededor. */
const VECES = { pieza: 3.3, caso: 2 } as const;
/** Pero a una pieza diminuta se llega hasta que mida al menos esta parte de `PIEZA`: más lejos se pierde entre las demás. */
const SE_VE = 0.45;
/** Si de varias iguales cada una mide menos que esto, a lo ancho y a lo alto, se va a una y las otras asoman a su lado. */
const SE_PIERDE = 0.17;
/**
 * O se ve la lámina entera, suelta sobre la página, o se ve de cerca, dentro de su filete. Entre una cosa y otra el
 * dibujo no cabe y se cortaría en el aire: a partir de `desde` se va hasta `hasta`, y si no, se queda entera.
 */
const DE_CERCA = { desde: 1.4, hasta: 2 } as const;
/** Un dibujo apaisado cabe mejor girado en una página estrecha. Se gira si con eso sale al menos así de grande. */
const GIRADO = { grados: -52, desde: 1.3 } as const;
/** Cuántas piezas lleva el hilo. */
const EN_EL_HILO = 16;
/** Cuántos nombres lleva la estampa, con cuántas piezas más se prueba si alguno no cabe y lo largo que puede ser uno. */
const NOMBRES = {
  ancho: { cuantos: 9, suplentes: 6, letras: 30 },
  estrecho: { cuantos: 4, suplentes: 4, letras: 20 },
} as const satisfies Readonly<Record<Tamano, object>>;

const TAMANOS = ['ancho', 'estrecho'] as const satisfies readonly Tamano[];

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
  readonly letreros: Readonly<Record<'juntas' | 'separadas', readonly Letrero[]>>;
}

const pisosDe = (montaje: Montaje): readonly Piso[] =>
  niveles(montaje).map(({ solidos, pose }) => ({
    solidos,
    pose,
    puntos: { juntas: porPieza(solidos, 0), separadas: porPieza(solidos, 1) },
    entero: { juntas: todoDe(solidos, 0), separadas: todoDe(solidos, 1) },
    letreros: { juntas: letrerosDe(solidos, 'juntas'), separadas: letrerosDe(solidos, 'separadas') },
  }));

/** Lo que mira una parada de un caso: cómo está todo en ese paso y qué más importa en él. */
interface EnUnPaso {
  readonly pisos: readonly Piso[];
  /** Todo lo que se llega a ver sin mover la cámara: lo de todos los pasos del caso. */
  readonly entero: readonly V3[];
  readonly relacionadas: ReadonlySet<IdPieza>;
  /** Lo que hay que ver a la vez que su pieza, de más a menos importante. */
  readonly aLaVista: readonly IdPieza[];
}

/** Una pieza y dónde está. */
interface LoQueOcupa {
  readonly cual: IdPieza;
  readonly puntos: readonly V3[];
}

/** Las piezas en las que cambia algo de un montaje a otro: se mueven, se encienden o dicen otra cosa. */
function lasQueCambian(antes: Montaje, ahora: Montaje): readonly IdPieza[] {
  const deAntes = new Map(niveles(antes).flatMap(({ solidos }) => solidos.map((uno) => [uno.id, uno])));
  return niveles(ahora).flatMap(({ solidos }) =>
    solidos.flatMap((solido) => {
      const suyo = deAntes.get(solido.id);
      const igual = suyo === solido || JSON.stringify(suyo) === JSON.stringify(solido);
      return igual || solido.pieza === undefined ? [] : [solido.pieza];
    }),
  );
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

/** Lo que mide una nube de puntos en cada eje. */
const loQueMide = (puntos: readonly V3[]): string =>
  ([0, 1, 2] as const)
    .map((eje) => {
      const suyos = puntos.map((p) => p[eje]);
      return (Math.max(...suyos) - Math.min(...suyos)).toFixed(3);
    })
    .join();

/** Lo que hay de una nube de puntos a otra igual. */
const deUnaAOtra = ([a = [0, 0, 0]]: readonly V3[], [b = a]: readonly V3[]): V3 => [
  b[0] - a[0],
  b[1] - a[1],
  b[2] - a[2],
];

/** Los sólidos de una pieza, si son varios y todos iguales: ocho líneas de una caché, los bytes de un número. */
function lasIguales(solidos: readonly Solido[], pieza: IdPieza, despiece: number) {
  const suyos = esquinasDe(solidos, despiece).filter(({ solido }) => solido.pieza === pieza);
  const hechuras = new Set(suyos.map(({ solido, puntos }) => `${solido.forma} ${loQueMide(puntos)}`));
  return suyos.length > 1 && hechuras.size === 1 ? suyos : [];
}

export function planoDe(
  { piezas, recorridos, relaciones = [] }: Explicada,
  { enReposo, enElPaso, alMirar }: MontajeLeido,
): Plano {
  const { ascendientes, descendientes } = parentesco(piezas);
  const pisos = pisosDe(enReposo);
  const topes = topesDe([
    enReposo,
    ...recorridos.flatMap(({ id, pasos }) => pasos.map((_, paso) => enElPaso(id, paso))),
    ...(alMirar === undefined ? [] : piezas.map(({ id }) => alMirar(id))),
  ]);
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
  const dondeEsta = (id: IdPieza, como: 'juntas' | 'separadas', suyos = pisos) => {
    for (const cual of [id, ...ascendientes(id)]) {
      const suyas = [cual, ...descendientes(cual)];
      for (const [nivel, { puntos }] of suyos.entries()) {
        const propios = puntos[como].get(cual);
        const hallados = propios ?? suyas.flatMap((una) => puntos[como].get(una) ?? []);
        if (hallados.length > 0)
          return { cual, nivel, puntos: hallados, propia: cual === id && propios !== undefined };
      }
    }
    return null;
  };

  /**
   * Hasta dónde hay que acercarse para leer lo que lleva escrito una pieza. Nada, si ya se lee o no lleva nada. Si son
   * varias iguales y con todas a la vista no se llega, se lee una sola y las demás asoman. De lo que hay que ver a la vez
   * que ella se queda en la vista todo lo que se pueda, empezando por lo primero.
   */
  const paraLeer = (
    { cual, puntos }: LoQueOcupa,
    letreros: readonly Letrero[],
    relacionadas: ReadonlySet<IdPieza>,
    {
      abierta,
      tamano,
      tope,
      unaSola = [],
      aLaVista = [],
    }: {
      readonly abierta: Pose;
      readonly tamano: Tamano;
      readonly tope: number;
      readonly unaSola?: readonly Letrero[];
      readonly aLaVista?: readonly LoQueOcupa[];
    },
  ): Acercarse | null => {
    const losDe = (una: LoQueOcupa): readonly Letrero[] =>
      letrerosDePieza(letreros, { pieza: una.cual, puntos: una.puntos, deDentro: descendientes(una.cual) });
    const [primera] = aLaVista;
    const propios = losDe({ cual, puntos });
    // Una flecha no lleva nada escrito: se lee lo primero de lo que hay que ver con ella.
    const suyos = propios.length === 0 && primera !== undefined ? losDe(primera) : propios;
    const papel = PAPELES[tamano];
    const minimo = LEGIBLE / LO_MENOS[tamano];
    const mideDesde = (pose: Pose, cuales = suyos): number =>
      laMasPequena(cuales, miradaDe(camaraDeEstampa(pose, papel.ancho, papel.alto)));
    const lejos = mideDesde(abierta);
    if (lejos >= minimo) return null;

    const esquinas = suyos.flatMap(esquinasDelLetrero);
    const conLasSuyas = [
      ...new Set([
        ...suyos,
        ...letreros.filter(({ pieza }) => pieza !== undefined && relacionadas.has(pieza)),
      ]),
    ];
    let mejor = { pose: abierta, mide: lejos, lejos };
    const conEllas = aLaVista.map((_, i) => {
      const juntas = [{ cual, puntos }, ...aLaVista.slice(0, aLaVista.length - i)];
      const escritos = [...new Set(juntas.flatMap(losDe))];
      const caben = [...juntas.flatMap((una) => una.puntos), ...escritos.flatMap(esquinasDelLetrero)];
      return [caben, escritos, abierta.altura] as const;
    });
    const intentos: readonly (readonly [readonly V3[], readonly Letrero[], number])[] = [
      ...conEllas,
      [conLasSuyas.flatMap(esquinasDelLetrero), conLasSuyas, abierta.altura],
      [[...puntos, ...esquinas], suyos, abierta.altura],
      [esquinas, suyos, abierta.altura],
      ...DESDE_ARRIBA.filter((altura) => altura > abierta.altura).map(
        (altura) => [esquinas, suyos, altura] as const,
      ),
    ];
    for (const [caben, cuales, altura] of intentos) {
      const pose = encuadrar(caben, { ...abierta, altura }, papel, PARA_LEER);
      if (pose === null) continue;
      const mide = mideDesde(pose, cuales);
      if (mide > mejor.mide) mejor = { pose, mide: mideDesde(pose), lejos };
      if (mide >= minimo) break;
    }
    if (mejor.mide < minimo && unaSola.length > 0) {
      for (const altura of [abierta.altura, ...DESDE_ARRIBA.filter((una) => una > abierta.altura)]) {
        const pose = encuadrar(unaSola.flatMap(esquinasDelLetrero), { ...abierta, altura }, papel, PARA_LEER);
        const mide = pose === null ? 0 : mideDesde(pose, unaSola);
        if (pose !== null && mide > mejor.mide) mejor = { pose, mide, lejos: mideDesde(abierta, unaSola) };
        if (mide >= minimo) break;
      }
    }
    const { pose, mide } = mejor;
    if (pose === abierta) return null;
    const desde = Math.min(1, (abierta.distancia - tope) / (abierta.distancia - pose.distancia));
    return {
      pose: poseCorta(pose),
      letra: [redondo(mejor.lejos), redondo(mide)],
      ...(desde > 0 && Number.isFinite(desde) ? { desde: redondo(desde) } : {}),
    };
  };

  const paradaEn = (id: IdPieza, como: 'juntas' | 'separadas', cerca: number, paso?: EnUnPaso): Parada => {
    const despiece = como === 'juntas' ? 0 : 1;
    const suyos = paso?.pisos ?? pisos;
    const hallada = dondeEsta(id, como, suyos);
    const piso = suyos[hallada?.nivel ?? 0];
    if (hallada === null || piso === undefined) return { pieza: id, nivel: 0, despiece };
    // En un paso de un caso importan todas: es ahí donde se ve que no son la misma.
    const iguales =
      paso === undefined
        ? piso.solidos.filter((uno) => uno.pieza === id && letrerosDe([uno]).length > 0)
        : [];
    const unaSola = iguales.length > 1 ? letrerosDe(iguales.slice(0, 1), como) : [];
    const hermanas = paso === undefined && hallada.propia ? lasIguales(piso.solidos, id, despiece) : [];
    const deEnMedio = hermanas[Math.floor((hermanas.length - 1) / 2)];
    /** Si, con todas a la vista, cada una es tan pequeña que no se sabe qué se está mirando. */
    const sePierde = (pose: Pose, tamano: Tamano): boolean => {
      if (deEnMedio === undefined) return false;
      const { x, y } = extension(deEnMedio.puntos, pose, tamano);
      return Math.max(x, y) < SE_PIERDE;
    };
    const poseEn = (
      tamano: Tamano,
    ): { readonly pose: Pose; readonly acercarse: Acercarse | null; readonly deUna: boolean } => {
      const papel = PAPELES[tamano];
      const enSuPapel = hallada.nivel === 0 ? reposo[tamano] : piso.pose;
      const visto = (hallada.nivel === 0 ? paso?.entero : undefined) ?? piso.entero[como];
      const deTodo = encuadrar(visto, enSuPapel, papel, EN_EL_AIRE[tamano]);
      // Si levantada cabe desde donde se ve en el papel, la cámara no se mueve.
      const entera =
        deTodo === null || seVenTodos(visto, conPasoAdelante(enSuPapel), papel)
          ? enSuPapel
          : { ...deTodo, distancia: Math.max(enSuPapel.distancia, deTodo.distancia / (1 - PASO_ADELANTE)) };
      const conElla = (paso?.aLaVista ?? []).flatMap((una) => {
        const suya = dondeEsta(una, como, suyos);
        return suya?.nivel === hallada.nivel ? [suya] : [];
      });
      const aLaVez = [...hallada.puntos, ...conElla.flatMap(({ puntos }) => puntos)];
      const deTodas = encuadrar(aLaVez, enSuPapel, papel, PIEZA[tamano]) ?? entera;
      const lejana = { ...deTodas, distancia: Math.max(deTodas.distancia, enSuPapel.distancia / cerca) };
      const una = sePierde(lejana, tamano) ? deEnMedio : undefined;
      const suya =
        una === undefined ? deTodas : (encuadrar(una.puntos, enSuPapel, papel, PIEZA[tamano]) ?? deTodas);
      const letreros = una === undefined ? piso.letreros[como] : letrerosDe([una.solido], como);
      const lasDeElla = enSuPapel.distancia / suya.distancia;
      // Entre varias iguales, la que se mira tiene que ser la que más ocupa: a esa se llega del todo.
      const alMenos = una !== undefined ? lasDeElla : paso === undefined ? lasDeElla * SE_VE : 0;
      const veces = Math.min(lasDeElla, Math.max(cerca, alMenos));
      const deCerca = { ...suya, distancia: enSuPapel.distancia / Math.max(DE_CERCA.hasta, veces) };
      // Al acercarse hasta donde ya hay filete, lo que ocupa casi toda la lámina se saldría con sus letreros.
      const seMiran = new Set([id, ...conElla.map(({ cual }) => cual)]);
      const caben = seVenTodos(
        letreros.filter(({ pieza }) => pieza !== undefined && seMiran.has(pieza)).flatMap(esquinasDelLetrero),
        conPasoAdelante(deCerca),
        papel,
      );
      const abierta = veces < DE_CERCA.desde || !caben ? entera : deCerca;
      // Dentro de una pieza siempre hay filete: se puede acercar cualquier cosa.
      const tope = hallada.nivel === 0 ? enSuPapel.distancia / DE_CERCA.hasta : Infinity;
      const relacionadas = paso?.relacionadas ?? new Set<IdPieza>();
      const loQueSeMira = una === undefined ? hallada : { ...hallada, puntos: una.puntos };
      const acercarse = paraLeer(loQueSeMira, letreros, relacionadas, {
        abierta,
        tamano,
        tope,
        unaSola,
        aLaVista: conElla,
      });
      return { pose: poseCorta(abierta), acercarse, deUna: una !== undefined };
    };
    const enCada = { ancho: poseEn('ancho'), estrecho: poseEn('estrecho') };
    const deCerca = TAMANOS.map((tamano): Mirada => {
      const { pose, acercarse } = enCada[tamano];
      return miradaDe(camaraDeEstampa(acercarse?.pose ?? pose, PAPELES[tamano].ancho, PAPELES[tamano].alto));
    });
    /** En cuántas de las dos páginas queda fuera un punto: de ahí no puede colgar un nombre. */
    const fuera = (lugar: V3): number =>
      TAMANOS.filter((tamano, i) => {
        const visto = deCerca[i]?.proyector(lugar);
        if (visto === undefined) return true;
        return (
          visto.x < 0 || visto.y < 0 || visto.x > PAPELES[tamano].ancho || visto.y > PAPELES[tamano].alto
        );
      }).length;
    const [mirada] = deCerca;
    // Yendo a una de varias iguales, el nombre cuelga de ella y no de la que asoma al lado.
    const seVaAUna = enCada.ancho.deUna || enCada.estrecho.deUna;
    const conNombre = piso.solidos.map((uno) => {
      if (!seVaAUna || uno.pieza !== id || uno.id === deEnMedio?.solido.id) return uno;
      const { pieza: _, ...sinNombre } = uno;
      return sinNombre;
    });
    const anclasDeUna = (una: IdPieza): readonly Ancla[] =>
      mirada === undefined ? [] : anclasDe(una, conNombre, despiece, mirada);
    const suyas = hallada.propia ? anclasDeUna(id) : [];
    // De una bandeja llena no se ve la bandeja: su nombre cuelga de lo que lleva.
    const anclas = suyas.length > 0 ? suyas : descendientes(id).flatMap(anclasDeUna);
    const [ancla] = anclas
      .flatMap(({ lugar, peor = 0 }) => (lugar === undefined ? [] : [{ lugar, peor, fuera: fuera(lugar) }]))
      .sort((a, b) => a.fuera - b.fuera || a.peor - b.peor);
    return {
      pieza: id,
      nivel: hallada.nivel,
      despiece,
      pose: enCada.ancho.pose,
      poseEstrecha: enCada.estrecho.pose,
      ...(enCada.ancho.acercarse === null ? {} : { acercarse: enCada.ancho.acercarse }),
      ...(enCada.estrecho.acercarse === null ? {} : { acercarseEnEstrecho: enCada.estrecho.acercarse }),
      ...(ancla === undefined ? {} : { ancla: enCorto(ancla.lugar) }),
      ...(seVaAUna && deEnMedio !== undefined
        ? {
            iguales: {
              una: deEnMedio.solido.id,
              lejos: Object.fromEntries(
                hermanas.map(({ solido, puntos }) => [
                  solido.id,
                  enCorto(deUnaAOtra(deEnMedio.puntos, puntos)),
                ]),
              ),
              en: TAMANOS.filter((tamano) => enCada[tamano].deUna),
            },
          }
        : {}),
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
  /** Si al tocar una pieza cambian otras, como las que hacen lo mismo que ella, hay que verlas a la vez. */
  const alTocarla = (id: IdPieza): EnUnPaso | undefined => {
    if (alMirar === undefined) return undefined;
    const suyo = alMirar(id);
    const cambian = [...new Set(lasQueCambian(enReposo, suyo))].filter((una) => una !== id);
    if (cambian.length === 0) return undefined;
    return {
      pisos: pisosDe(suyo),
      entero: todoDe(suyo.solidos, 1),
      relacionadas: new Set(cambian),
      aLaVista: cambian,
    };
  };
  const sinNombres = piezas.map(({ id }): Parada => {
    const enElHilo = id === primera || delHilo.has(id) ? {} : { enElHilo: false };
    if (id !== primera) return { ...paradaEn(id, 'separadas', VECES.pieza, alTocarla(id)), ...enElHilo };
    // Se empieza por la lámina entera, tal como está en el papel.
    const { ancla } = paradaEn(id, 'juntas', 1);
    return { pieza: id, nivel: 0, despiece: 0, ...(ancla === undefined ? {} : { ancla }) };
  });

  const enlazadas = (id: IdPieza): readonly IdPieza[] =>
    relaciones.flatMap(({ desde, hacia }) => (desde === id ? [hacia] : hacia === id ? [desde] : []));
  const encendidas = (montaje: Montaje): ReadonlySet<IdPieza | undefined> =>
    new Set(
      niveles(montaje).flatMap(({ solidos }) =>
        solidos.flatMap(({ pieza, luz = 0 }) => (luz > 0 ? [pieza] : [])),
      ),
    );
  /** Lo que se relaciona con una pieza en un paso: lo que cambia en él y lo que está unido a ella y encendido. */
  const relacionadasEn = (id: IdPieza, antes: Montaje, ahora: Montaje): ReadonlySet<IdPieza> => {
    const conLuz = encendidas(ahora);
    return new Set<IdPieza>([
      ...lasQueCambian(antes, ahora),
      ...enlazadas(id).filter((una) => conLuz.has(una)),
    ]);
  };
  /** Lo que hay escrito delante en una parada, lo que es de su pieza y dónde está ella. */
  const loQueSeLeeEn = (pieza: IdPieza, suyos: readonly Piso[]): Omit<EnUnaParada, 'parada'> => {
    const hallada = dondeEsta(pieza, 'juntas', suyos);
    const letreros = suyos[hallada?.nivel ?? 0]?.letreros.juntas ?? [];
    if (hallada === null) return { letreros, suyos: [], puntos: [] };
    const { cual, puntos } = hallada;
    return {
      letreros,
      puntos,
      suyos: letrerosDePieza(letreros, { pieza: cual, puntos, deDentro: descendientes(cual) }),
    };
  };
  const casoDe = ({ id, pasos }: Recorrido): readonly Parada[] => {
    const montajes = pasos.map((_, paso) => enElPaso(id, paso));
    const entero = [...new Set(montajes)].flatMap(({ solidos }) => todoDe(solidos, 0));
    const paradas: Parada[] = [];
    let antes: EnUnaParada | null = null;
    for (const [paso, { pieza, aLaVista = [] }] of pasos.entries()) {
      const ahora = montajes[paso] ?? enReposo;
      const relacionadas = relacionadasEn(pieza, montajes[paso - 1] ?? enReposo, ahora);
      const suyos = pisosDe(ahora);
      const { suelta: _, ...sola } = paradaEn(pieza, 'juntas', VECES.caso, {
        pisos: suyos,
        entero,
        relacionadas,
        aLaVista,
      });
      const suya: EnUnaParada = { parada: sola, ...loQueSeLeeEn(pieza, suyos) };
      const parada: Parada = antes === null ? sola : siguiendo(antes, suya);
      paradas.push(parada);
      antes = { ...suya, parada };
    }
    return paradas;
  };
  const nombreDe = (id: IdPieza): string => piezas.find((una) => una.id === id)?.nombre ?? '';
  /** Los nombres que caben en una estampa sin tapar nada, ni cruzar otra pieza, ni tachar lo que hay escrito. */
  const nombradasEn = (tamano: Tamano): ReadonlySet<IdPieza> => {
    const { cuantos, suplentes, letras } = NOMBRES[tamano];
    const cortas = dibujadas.filter((id) => Array.from(nombreDe(id)).length <= letras);
    const dibujado = { solidos: enReposo.solidos, pose: poseCorta(reposo[tamano]), topes };
    const nombrar = nombradorDe(dibujado, tamano, nombreDe);
    /** De unas cuantas, las que no tienen un sitio limpio si se escriben todas. */
    const sinSitio = (cuales: readonly IdPieza[]): readonly IdPieza[] => {
      const limpios = new Set(
        nombrar(piezas.flatMap(({ id }) => (cuales.includes(id) ? [id] : []))).flatMap((una) =>
          una.pisa + una.tapa + una.tacha === 0 ? [una.pieza] : [],
        ),
      );
      return cuales.filter((id) => !limpios.has(id));
    };
    // La que no cabe ni ella sola no va a caber con otras.
    const candidatas = [...principales(cortas, comparar, cuantos + suplentes)].filter(
      (id) => sinSitio([id]).length === 0,
    );
    // Se quitan de una en una, empezando por la que menos importa: con una menos, a otra le puede quedar sitio.
    let elegidas = candidatas.slice(0, cuantos);
    for (let malas = sinSitio(elegidas); malas.length > 0; malas = sinSitio(elegidas))
      elegidas = elegidas.filter((id) => id !== malas.at(-1));
    // En el hueco que dejan se prueba con las siguientes.
    for (const otra of candidatas.slice(cuantos)) {
      if (elegidas.length === cuantos) break;
      const conElla = [...elegidas, otra];
      if (sinSitio(conElla).length === 0) elegidas = conElla;
    }
    return new Set(elegidas);
  };
  const [aLoAncho, enEstrecho] = [nombradasEn('ancho'), nombradasEn('estrecho')];
  return {
    reposo: { ancho: poseCorta(reposo.ancho), estrecho: poseCorta(reposo.estrecho) },
    paradas: sinNombres.map((parada): Parada => {
      const [enUna, enOtra] = [aLoAncho.has(parada.pieza), enEstrecho.has(parada.pieza)];
      if (!enUna && !enOtra) return parada;
      return { ...parada, enLaEstampa: enUna && enOtra ? 'siempre' : enUna ? 'a-lo-ancho' : 'en-estrecho' };
    }),
    casos: Object.fromEntries(recorridos.map((recorrido) => [recorrido.id, casoDe(recorrido)])),
    topes,
  };
}

type EnUnaParada = { readonly parada: Parada } & Omit<EnElPaso, 'camara'>;

/** Una parada, con las cámaras cambiadas lo justo para que no se borre lo que se leía en la anterior. */
function siguiendo(antes: EnUnaParada, ahora: EnUnaParada): Parada {
  const { parada } = ahora;
  if (parada.nivel !== antes.parada.nivel) return parada;
  const enCada = TAMANOS.map((tamano): Camara | null => {
    const [deAntes, suya] = [camaraEn(antes.parada, tamano), camaraEn(parada, tamano)];
    if (deAntes === null || suya === null) return null;
    return seguirLeyendo({ ...antes, camara: deAntes }, { ...ahora, camara: suya }, tamano);
  });
  const [ancho, estrecho] = enCada;
  const { acercarse: _, acercarseEnEstrecho: __, ...resto } = parada;
  if (ancho === undefined || ancho === null || estrecho === undefined || estrecho === null) return parada;
  return {
    ...resto,
    pose: poseCorta(ancho.abierta),
    poseEstrecha: poseCorta(estrecho.abierta),
    ...(ancho.acercarse === null ? {} : { acercarse: ancho.acercarse }),
    ...(estrecho.acercarse === null ? {} : { acercarseEnEstrecho: estrecho.acercarse }),
  };
}

function camaraEn(parada: Parada, tamano: Tamano): Camara | null {
  const [abierta, acercarse = null] =
    tamano === 'ancho'
      ? [parada.pose, parada.acercarse]
      : [parada.poseEstrecha ?? parada.pose, parada.acercarseEnEstrecho];
  return abierta === undefined ? null : { abierta, acercarse };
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
function extension(
  puntos: readonly V3[],
  pose: Pose,
  tamano: Tamano = 'ancho',
): { readonly x: number; readonly y: number } {
  const { ancho, alto } = PAPELES[tamano];
  const { proyector } = miradaDe(camaraDeEstampa(pose, ancho, alto));
  const vistos = puntos.map(proyector);
  const largo = (de: readonly number[]): number => (de.length === 0 ? 0 : Math.max(...de) - Math.min(...de));
  return { x: largo(vistos.map(({ x }) => x)) / ancho, y: largo(vistos.map(({ y }) => y)) / alto };
}
