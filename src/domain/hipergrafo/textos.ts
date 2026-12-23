/**
 * Los textos del grafo que lee el lector, con dos capas encima del original:
 *
 * 1. La ortografía (`datos/ortografia/grafo.es.json`): pone las tildes que faltan y nada más, porque al
 *    quitárselas tiene que salir exactamente el original (`ortografia.ts`).
 * 2. Las correcciones de contenido (`datos/correcciones/grafo.json`): erratas de letras y afirmaciones
 *    falsas, cada una con su motivo y, si es de contenido, con la obra que lo demuestra. Sustituyen el
 *    texto entero y mandan sobre la ortografía del mismo campo.
 *
 * 158 aristas se escribieron juntando textos de sus dos hitos (`componer`), que van seguidos en la lista de su
 * tema. Eso no hace a uno causa del otro. La tabla de correcciones dice cuáles solo son vecinos, y entonces se lee
 * eso, y a las que sí son causa les escribe su razón. Las demás se vuelven a componer con los textos ya corregidos.
 *
 * Los archivos originales no se tocan. Cada corrección de contenido queda anotada en su elemento, y en
 * las aristas que repiten su texto, para que su página pueda decir qué se ha corregido y por qué.
 */
import type { IdRecurso } from '../compartido/identificadores.ts';
import { esTipoDeArista, TIPOS_DE_ARISTA } from './hipergrafo.ts';
import type { TipoDeArista } from './hipergrafo.ts';
import { dondeDifieren, respetaElOriginal } from './ortografia.ts';
import type { AristaOriginal, DatosOriginales, HitoOriginal } from './original.ts';

/** Elemento → campo original en inglés → texto corregido. */
export type TextosDelGrafo = ReadonlyMap<string, ReadonlyMap<string, string>>;

export interface CorreccionDeContenido {
  readonly id: string;
  /** El campo original, en inglés: `new_limit_or_cost`. Además de los textos, el `type` de una arista. */
  readonly campo: string;
  /** Una errata cambia letras; una corrección de contenido cambia lo que se afirma. */
  readonly clase: 'errata' | 'contenido';
  /** Lo que dice el grafo original, entero: si el original cambia, la corrección deja de valer. */
  readonly dice: string;
  readonly debeDecir: string;
  readonly motivo: string;
  /** Obras del catálogo que lo demuestran. No la necesita una errata, ni decir que dos vecinos de lista solo lo son. */
  readonly fuentes: readonly IdRecurso[];
}

/** Lo que la página de un elemento puede contar de una corrección. */
export interface CorreccionAplicada {
  /** El campo del dominio: `nuevoLimite`. */
  readonly campo: string;
  readonly clase: 'errata' | 'contenido';
  readonly decia: string;
  readonly motivo: string;
  readonly fuentes: readonly IdRecurso[];
}

export interface TextosCorregidos {
  readonly datos: DatosOriginales;
  readonly correcciones: ReadonlyMap<string, readonly CorreccionAplicada[]>;
  readonly problemas: readonly string[];
}

/** Así se escribieron 158 aristas: el arco y el límite del hito de origen, y el mecanismo del de destino. */
export function componer(arco: string, limite: string, mecanismo: string): string {
  return `[${arco}] ${limite} -> ${mecanismo}`;
}

/** Lo que se lee de dos hitos que solo van seguidos en la lista de su tema. */
export const vecinos = (arco: string): string => `Van seguidos en la lista «${arco}».`;

interface Texto {
  readonly original: string;
  /** Cómo se llama el campo en el dominio. */
  readonly nombre: string;
}

function textosOriginales(datos: DatosOriginales): ReadonlyMap<string, ReadonlyMap<string, Texto>> {
  const textos = new Map<string, ReadonlyMap<string, Texto>>();
  const reunir = (id: string, campos: readonly (readonly [string, string, string])[]): void => {
    textos.set(id, new Map(campos.map(([campo, nombre, original]) => [campo, { original, nombre }])));
  };
  for (const hito of datos.hitos) {
    reunir(hito.id, [
      ['title', 'titulo', hito.title],
      ['era', 'era', hito.era],
      ['evolutionary_arc', 'arco', hito.evolutionary_arc],
      ['previous_problem', 'problemaPrevio', hito.previous_problem],
      ['mechanism_or_pattern', 'mecanismo', hito.mechanism_or_pattern],
      ['what_it_solved', 'queResolvio', hito.what_it_solved],
      ['new_limit_or_cost', 'nuevoLimite', hito.new_limit_or_cost],
    ]);
  }
  for (const arista of datos.aristas) reunir(arista.id, [['rationale', 'porQue', arista.rationale]]);
  for (const he of datos.hiperaristas) {
    reunir(he.id, [
      ['title', 'titulo', he.title],
      ['theme', 'tema', he.theme],
    ]);
  }
  for (const ruta of [...datos.rutas, ...datos.carpetas]) {
    reunir(ruta.id, [
      ['title', 'titulo', ruta.title],
      ['description', 'descripcion', ruta.description],
    ]);
  }
  return textos;
}

/** Las aristas cuyo texto, en el original, es la composición de los de sus dos hitos. */
function aristasCompuestas(
  datos: DatosOriginales,
): ReadonlyMap<string, { readonly origen: HitoOriginal; readonly destino: HitoOriginal }> {
  const hitos = new Map<string, HitoOriginal>(datos.hitos.map((hito) => [hito.id, hito]));
  const compuestas = new Map<string, { readonly origen: HitoOriginal; readonly destino: HitoOriginal }>();
  for (const arista of datos.aristas) {
    const origen = hitos.get(arista.source);
    const destino = hitos.get(arista.target);
    if (
      origen !== undefined &&
      destino !== undefined &&
      arista.rationale ===
        componer(origen.evolutionary_arc, origen.new_limit_or_cost, destino.mechanism_or_pattern)
    ) {
      compuestas.set(arista.id, { origen, destino });
    }
  }
  return compuestas;
}

export function corregirTextos(
  datos: DatosOriginales,
  ortografia: TextosDelGrafo,
  correcciones: readonly CorreccionDeContenido[],
): TextosCorregidos {
  const originales = textosOriginales(datos);
  const compuestas = aristasCompuestas(datos);
  const obras = new Set(datos.obras.map((obra) => obra.id));
  const tipos = new Map<string, Texto>(
    datos.aristas.map((arista) => [arista.id, { original: arista.type, nombre: 'tipo' }]),
  );
  const finales = new Map<string, Map<string, string>>();
  const fijar = (id: string, campo: string, texto: string): void => {
    const campos = finales.get(id) ?? new Map<string, string>();
    campos.set(campo, texto);
    finales.set(id, campos);
  };
  const problemas: string[] = [];

  for (const [id, campos] of ortografia) {
    const textos = originales.get(id);
    if (textos === undefined) {
      problemas.push(`La ortografía corrige «${id}», que no está en el grafo.`);
      continue;
    }
    for (const [campo, corregido] of campos) {
      const texto = textos.get(campo);
      if (texto === undefined) {
        problemas.push(`La ortografía corrige «${id}».${campo}, que no es un texto para el lector.`);
      } else {
        const diferencia = dondeDifieren(texto.original, corregido);
        if (diferencia === null) fijar(id, campo, corregido);
        else {
          problemas.push(
            `La ortografía de «${id}».${campo} ${diferencia.motivo}: «${diferencia.original}» pasa a «${diferencia.corregido}».`,
          );
        }
      }
    }
  }

  const veces = new Map<string, number>();
  for (const { id, campo } of correcciones)
    veces.set(`«${id}».${campo}`, (veces.get(`«${id}».${campo}`) ?? 0) + 1);
  for (const [donde, n] of veces) {
    if (n > 1) problemas.push(`La corrección de ${donde} aparece ${n} veces.`);
  }

  const aplicadas = new Map<string, CorreccionAplicada[]>();
  const anotar = (id: string, anotacion: CorreccionAplicada): void => {
    aplicadas.set(id, [...(aplicadas.get(id) ?? []), anotacion]);
  };
  const porCampo = new Map<string, CorreccionDeContenido>();
  const vistas = new Set<string>();
  for (const fila of correcciones) {
    const donde = `La corrección de «${fila.id}».${fila.campo}`;
    if (vistas.has(donde)) continue;
    vistas.add(donde);
    const textos = originales.get(fila.id);
    const deTipo = fila.campo === 'type';
    const texto = deTipo ? tipos.get(fila.id) : textos?.get(fila.campo);
    const compuesta = compuestas.has(fila.id);
    const soloVecinos = compuesta && deTipo && fila.debeDecir === 'related_topic';
    const rotas = fila.fuentes.filter((fuente) => !obras.has(fuente));
    if (textos === undefined) problemas.push(`${donde} apunta a algo que no está en el grafo.`);
    else if (texto === undefined) problemas.push(`${donde} apunta a algo que no es un texto para el lector.`);
    else if (compuesta && !deTipo && fila.debeDecir.startsWith('[')) {
      problemas.push(`${donde} va en los hitos: la arista repite sus textos y se corrige con ellos.`);
    } else if (texto.original !== fila.dice) {
      problemas.push(`${donde} ya no corresponde: el grafo dice «${texto.original}».`);
    } else if (deTipo && !esTipoDeArista(fila.debeDecir)) {
      problemas.push(`${donde} pone «${fila.debeDecir}», y los tipos son ${TIPOS_DE_ARISTA.join(', ')}.`);
    } else if (respetaElOriginal(fila.dice, fila.debeDecir)) {
      problemas.push(`${donde} solo pone tildes, eñes o diéresis: va en la ortografía.`);
    } else if (fila.clase === 'contenido' && fila.fuentes.length === 0 && !soloVecinos) {
      problemas.push(`${donde} es de contenido y no cita la obra que lo demuestra.`);
    } else if (rotas.length > 0) {
      for (const rota of rotas) problemas.push(`${donde} cita «${rota}», que no está en el catálogo.`);
    } else {
      fijar(fila.id, fila.campo, fila.debeDecir);
      porCampo.set(`${fila.id}\n${fila.campo}`, fila);
      const { clase, dice, motivo, fuentes } = fila;
      anotar(fila.id, { campo: texto.nombre, clase, decia: dice, motivo, fuentes });
    }
  }

  const final = (id: string, campo: string, original: string): string =>
    finales.get(id)?.get(campo) ?? original;
  const corregirHito = (hito: HitoOriginal): HitoOriginal => ({
    ...hito,
    title: final(hito.id, 'title', hito.title),
    era: final(hito.id, 'era', hito.era),
    evolutionary_arc: final(hito.id, 'evolutionary_arc', hito.evolutionary_arc),
    previous_problem: final(hito.id, 'previous_problem', hito.previous_problem),
    mechanism_or_pattern: final(hito.id, 'mechanism_or_pattern', hito.mechanism_or_pattern),
    what_it_solved: final(hito.id, 'what_it_solved', hito.what_it_solved),
    new_limit_or_cost: final(hito.id, 'new_limit_or_cost', hito.new_limit_or_cost),
  });

  function tipoDe({ id, type }: AristaOriginal): TipoDeArista {
    const corregido = porCampo.get(`${id}\ntype`)?.debeDecir;
    return corregido !== undefined && esTipoDeArista(corregido) ? corregido : type;
  }

  function porQue(arista: AristaOriginal): string {
    const compuesta = compuestas.get(arista.id);
    if (compuesta === undefined || porCampo.has(`${arista.id}\nrationale`))
      return final(arista.id, 'rationale', arista.rationale);
    const [origen, destino] = [corregirHito(compuesta.origen), corregirHito(compuesta.destino)];
    if (tipoDe(arista) === 'related_topic') return vecinos(origen.evolutionary_arc);
    const repetidos = [
      porCampo.get(`${origen.id}\nevolutionary_arc`),
      porCampo.get(`${origen.id}\nnew_limit_or_cost`),
      porCampo.get(`${destino.id}\nmechanism_or_pattern`),
    ];
    for (const fila of repetidos) {
      if (fila !== undefined) {
        const { clase, motivo, fuentes } = fila;
        anotar(arista.id, { campo: 'porQue', clase, decia: arista.rationale, motivo, fuentes });
      }
    }
    return componer(origen.evolutionary_arc, origen.new_limit_or_cost, destino.mechanism_or_pattern);
  }

  const corregidos: DatosOriginales = {
    obras: datos.obras,
    hitos: datos.hitos.map(corregirHito),
    aristas: datos.aristas.map((arista) => ({
      ...arista,
      type: tipoDe(arista),
      rationale: porQue(arista),
    })),
    hiperaristas: datos.hiperaristas.map((he) => ({
      ...he,
      title: final(he.id, 'title', he.title),
      theme: final(he.id, 'theme', he.theme),
    })),
    rutas: datos.rutas.map((ruta) => ({
      ...ruta,
      title: final(ruta.id, 'title', ruta.title),
      description: final(ruta.id, 'description', ruta.description),
    })),
    carpetas: datos.carpetas.map((carpeta) => ({
      ...carpeta,
      title: final(carpeta.id, 'title', carpeta.title),
      description: final(carpeta.id, 'description', carpeta.description),
    })),
  };
  return { datos: corregidos, correcciones: aplicadas, problemas };
}
