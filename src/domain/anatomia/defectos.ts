/**
 * Defectos que harían que un dibujo prometiese algo que no enseña.
 *
 * Ocho rectángulos con nombre no son una lámina. Cada pieza tiene que explicar qué es y por qué
 * existe, y estar unida a algo; y el dibujo entero tiene que saber contar al menos un proceso.
 */
import type { IdPieza } from '../compartido/identificadores.ts';
import type { Anatomia, Entrada, Lugar, Pieza, Recorrido, Tramo } from './anatomia.ts';
import { defectosDeUniones } from './desmontar.ts';
import { LECTURAS } from './relacion.ts';
import type { Relacion } from './relacion.ts';

const PATRON_DE_PIEZA = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/u;

const vacio = (texto: string): boolean => texto.trim() === '';

/** Vacío si la anatomía está completa. */
export function defectosDeAnatomia(anatomia: Anatomia): readonly string[] {
  const porId = new Map(anatomia.piezas.map((pieza) => [pieza.id, pieza]));
  return [
    ...defectosDePiezas(anatomia, porId),
    ...defectosDeMedidas(anatomia.piezas, porId),
    ...defectosDeRelaciones(anatomia, porId),
    ...defectosDeRecorridos(anatomia.recorridos, porId),
    ...defectosDeUniones(anatomia),
  ];
}

type PorId = ReadonlyMap<IdPieza, Pieza>;

function seContieneASiMisma(pieza: Pieza, porId: PorId): boolean {
  const vistas = new Set<Pieza>();
  let actual = porId.get(pieza.padre ?? '');
  while (actual !== undefined && !vistas.has(actual)) {
    if (actual === pieza) return true;
    vistas.add(actual);
    actual = porId.get(actual.padre ?? '');
  }
  return false;
}

function defectosDePiezas({ piezas, relaciones, recorridos }: Anatomia, porId: PorId): readonly string[] {
  // El destino de un vínculo con otra lámina no es una pieza de esta, aunque se llame igual.
  const internas = relaciones.filter((relacion) => relacion.enLamina === undefined);
  const relacionadas = new Set([
    ...relaciones.map((relacion) => relacion.desde),
    ...internas.map((relacion) => relacion.hacia),
  ]);
  const contenedoras = new Set(piezas.map((pieza) => pieza.padre));
  const imprescindibles = new Set(
    internas.filter((relacion) => relacion.tipo === 'necesita').map((relacion) => relacion.hacia),
  );
  const vistas = new Set<IdPieza>();

  return piezas.flatMap((pieza) => {
    const { id, padre, nombre, queEs, porQue, sinElla, familia, casos = [] } = pieza;
    const defectos: string[] = [];
    if (vistas.has(id)) defectos.push(`La pieza «${id}» está declarada dos veces`);
    vistas.add(id);
    if (!PATRON_DE_PIEZA.test(id)) defectos.push(`«${id}» no es un identificador de pieza válido`);
    if (padre !== null && !porId.has(padre))
      defectos.push(`«${id}» forma parte de «${padre}», que no existe`);
    if (seContieneASiMisma(pieza, porId)) defectos.push(`«${id}» acaba siendo parte de sí misma`);
    if (vacio(nombre) || vacio(queEs) || vacio(porQue)) {
      defectos.push(`«${id}» no explica qué es o por qué existe`);
    }
    const situaciones = new Set(casos.map(({ cuando }) => cuando.trim()));
    if (situaciones.size < casos.length || casos.some(({ cuando, pasa }) => vacio(cuando) || vacio(pasa))) {
      defectos.push(`«${id}» tiene un caso repetido o a medio escribir`);
    }
    for (const { cuando, recorrido } of casos) {
      if (recorrido !== undefined && !recorridos.some((uno) => uno.id === recorrido))
        defectos.push(`En «${id}», el caso «${cuando}» pide el recorrido «${recorrido}», que no existe`);
    }
    if (imprescindibles.has(id) && vacio(sinElla ?? '')) {
      defectos.push(`Otras piezas necesitan «${id}» y no se dice qué pasa sin ella`);
    }
    if (!relacionadas.has(id) && !contenedoras.has(id)) defectos.push(`«${id}» no se relaciona con nada`);
    if (familia !== undefined && !(Number.isInteger(familia.cuantas) && familia.cuantas > 1)) {
      defectos.push(`«${id}» representa a una familia de ${familia.cuantas}`);
    }
    return defectos;
  });
}

/** Un tramo con sus extremos como enteros exactos: una dirección no cabe siempre en un `number`. */
function extremosDe({ desde, hasta }: Tramo): readonly [bigint, bigint] | null {
  const entero = (lugar: Lugar): boolean =>
    typeof lugar === 'number' ? Number.isSafeInteger(lugar) && lugar >= 0 : /^0x[0-9a-f]+$/iu.test(lugar);
  return entero(desde) && entero(hasta) ? [BigInt(desde), BigInt(hasta)] : null;
}

/** Cantidades y tramos que el dibujo no podría enseñar a escala sin mentir. */
function defectosDeMedidas(piezas: readonly Pieza[], porId: PorId): readonly string[] {
  return piezas.flatMap((pieza, i) => {
    const { id, padre, cabida = [], ocupa } = pieza;
    const defectos = cabida
      .filter(({ cuantos, de }) => !(Number.isSafeInteger(cuantos) && cuantos > 0) || vacio(de))
      .map(({ cuantos, de }) => `En «${id}» caben ${cuantos} «${de}»`);
    if (ocupa === undefined) return defectos;
    const suyo = extremosDe(ocupa);
    if (suyo === null || suyo[0] > suyo[1] || vacio(ocupa.regla)) {
      return [...defectos, `«${id}» ocupa de ${ocupa.desde} a ${ocupa.hasta} de «${ocupa.regla}»`];
    }
    const enLaMismaRegla = (otra: Pieza | undefined): readonly [bigint, bigint] | null =>
      otra?.ocupa?.regla === ocupa.regla ? extremosDe(otra.ocupa) : null;
    const madre = enLaMismaRegla(porId.get(padre ?? ''));
    if (madre !== null && (suyo[0] < madre[0] || suyo[1] > madre[1])) {
      defectos.push(`«${id}» ocupa más de lo que ocupa «${padre}», que la contiene`);
    }
    for (const hermana of piezas.slice(i + 1)) {
      const otro = hermana.padre === padre ? enLaMismaRegla(hermana) : null;
      if (otro !== null && suyo[0] <= otro[1] && otro[0] <= suyo[1]) {
        defectos.push(`«${id}» y «${hermana.id}» ocupan el mismo trozo de «${ocupa.regla}»`);
      }
    }
    return defectos;
  });
}

function claveDe({ tipo, desde, hacia, enLamina, matiz }: Relacion): string {
  const extremos =
    LECTURAS[tipo].simetrica && enLamina === undefined ? [desde, hacia].sort() : [desde, hacia];
  return JSON.stringify([tipo, matiz ?? null, enLamina ?? null, ...extremos]);
}

function defectosDeRelaciones({ relaciones, matices = [] }: Anatomia, porId: PorId): readonly string[] {
  const vistas = new Set<string>();
  const grupos = new Map<string, Relacion[]>();
  const defectos = relaciones.flatMap((relacion) => {
    const { tipo, desde, hacia, enLamina, explicacion, matiz, quorum } = relacion;
    const lectura = `La relación ${desde} —${matiz ?? tipo}→ ${hacia}`;
    const suyos: string[] = [];
    if (!porId.has(desde)) suyos.push(`${lectura} menciona la pieza inexistente «${desde}»`);
    if (enLamina === undefined && !porId.has(hacia)) {
      suyos.push(`${lectura} menciona la pieza inexistente «${hacia}»`);
    }
    if (enLamina === undefined && desde === hacia) suyos.push(`${lectura} une una pieza consigo misma`);
    if (vacio(explicacion)) suyos.push(`${lectura} no explica qué une a las dos piezas`);
    const clave = claveDe(relacion);
    if (vistas.has(clave)) suyos.push(`${lectura} está repetida`);
    vistas.add(clave);
    if (matiz !== undefined && !matices.some(({ id, verbo }) => id === matiz && verbo === tipo)) {
      suyos.push(`${lectura} usa un matiz que no está declarado para «${tipo}»`);
    }
    if (quorum !== undefined) {
      if (tipo !== 'necesita') suyos.push(`${lectura} no puede llevar quórum: solo «necesita» lo admite`);
      const clave = JSON.stringify([desde, quorum.grupo]);
      grupos.set(clave, [...(grupos.get(clave) ?? []), relacion]);
    }
    return suyos;
  });
  return [...defectos, ...[...grupos.values()].flatMap(defectosDeQuorum)];
}

function defectosDeQuorum(miembros: readonly Relacion[]): readonly string[] {
  const [primero] = miembros;
  if (primero?.quorum === undefined) return [];
  const { grupo, minimo } = primero.quorum;
  const quien = `El grupo «${grupo}» de «${primero.desde}»`;
  if (miembros.some((miembro) => miembro.quorum?.minimo !== minimo)) {
    return [`${quien} declara mínimos distintos`];
  }
  return Number.isInteger(minimo) && minimo >= 1 && minimo <= miembros.length
    ? []
    : [`${quien} exige ${minimo} de ${miembros.length}`];
}

function defectosDeRecorridos(recorridos: readonly Recorrido[], porId: PorId): readonly string[] {
  if (recorridos.length === 0) return ['No cuenta ningún recorrido'];
  const vistos = new Set<string>();
  return recorridos.flatMap(({ id, titulo, pasos, entradas = [] }) => {
    const suyos: string[] = [];
    if (vistos.has(id)) suyos.push(`El recorrido «${id}» está repetido`);
    vistos.add(id);
    if (vacio(titulo) || pasos.some((paso) => vacio(paso.texto))) {
      suyos.push(`El recorrido «${id}» tiene pasos sin explicar`);
    }
    for (const pieza of pasos.flatMap(({ pieza: suya, aLaVista = [] }) => [suya, ...aLaVista])) {
      if (!porId.has(pieza)) suyos.push(`El recorrido «${id}» menciona la pieza inexistente «${pieza}»`);
    }
    return [...suyos, ...defectosDeEntradas(id, entradas)];
  });
}

/** Los números que puede cambiar quien lee: cada uno con su nombre, sus límites y uno para empezar que esté entre ellos. */
function defectosDeEntradas(recorrido: string, entradas: readonly Entrada[]): readonly string[] {
  return entradas.flatMap(({ id, nombre, desde, hasta, alEmpezar }, i) => {
    const cual = `El número «${id}» del recorrido «${recorrido}»`;
    return [
      ...(entradas.findIndex((otra) => otra.id === id) < i ? [`${cual} está repetido`] : []),
      ...(vacio(nombre) ? [`${cual} no tiene nombre`] : []),
      ...([desde, hasta, alEmpezar].every(Number.isSafeInteger) ? [] : [`${cual} no es un entero`]),
      ...(desde < hasta ? [] : [`${cual} no se puede cambiar: sus dos límites son el mismo`]),
      ...(alEmpezar >= desde && alEmpezar <= hasta ? [] : [`${cual} empieza fuera de sus límites`]),
    ];
  });
}
