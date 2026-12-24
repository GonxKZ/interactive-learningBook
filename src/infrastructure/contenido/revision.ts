/**
 * Lo que le falta al libro, visto desde cada capítulo.
 *
 * Junta en una sola lista lo que se sabe después de leer el contenido: archivos mal escritos, enlaces que
 * no llevan a ninguna parte, términos usados antes de tiempo y promesas del plan que el texto no cumple.
 * Cada hallazgo dice de qué capítulo es y si lo tiene que resolver quien lo escribe, para que un capítulo
 * se pueda comprobar solo, aunque los demás no existan todavía.
 */
import { buscarEscena, buscarEscenaDeInstrumento } from '#aplicacion/laboratorio/registro.ts';
import type { Registro } from '#aplicacion/laboratorio/registro.ts';
import type { Biblioteca } from '#aplicacion/libro/libro.ts';
import { defectosDeAnatomia } from '#dominio/anatomia/defectos.ts';
import { defectosDeLaminas } from '#dominio/anatomia/lamina.ts';
import { esIdInstrumento, esIdLaboratorio } from '#dominio/compartido/identificadores.ts';
import type { IdCapitulo, IdMesa, IdTermino } from '#dominio/compartido/identificadores.ts';
import { claseDe } from '#dominio/conexiones/conexiones.ts';
import type { Elemento } from '#dominio/conexiones/conexiones.ts';
import { SENTIDOS, sentidoDe } from '#dominio/conexiones/sentidos.ts';
import type { Sentido } from '#dominio/conexiones/sentidos.ts';
import { capitulosDe } from '#dominio/curriculo/capitulo.ts';
import { crearJuez, duenos } from '#dominio/curriculo/destinos.ts';
import { dependencias, revisarLectura } from '#dominio/curriculo/lectura.ts';
import { palabrasCorrientes, titulosAjenos } from '#dominio/curriculo/titulos.ts';
import type { Titulos } from '#dominio/curriculo/titulos.ts';
import { crearVocabulario } from '#dominio/curriculo/vocabulario.ts';
import type { NombresDeTermino } from '#dominio/curriculo/vocabulario.ts';
import { defectosDeTerminos } from '#dominio/ontologia/vecindario.ts';
import type { CapituloLeido, Lectura } from './contenido.ts';
import { crearLocalizador, lineaQueNombra } from './localizador.ts';
import { situarTexto } from './situar.ts';

export interface Hallazgo {
  /**
   * `error`: un hilo suelto, que hay que atar para publicar el capítulo.
   * `por-hacer`: algo del propio capítulo que puede llegar en otra entrega.
   * `en-espera`: algo que tiene que hacer otro.
   * `repasar`: un consejo. Quizá el lector no conozca una palabra, y eso solo lo sabe quien escribe.
   */
  readonly clase: 'error' | 'por-hacer' | 'en-espera' | 'repasar';
  /** De qué capítulo es; `null` si no es de ninguno, como el plan de un volumen o un laboratorio. */
  readonly capitulo: IdCapitulo | null;
  readonly archivo: string;
  readonly linea: number | null;
  readonly que: string;
  readonly arreglo: string;
  /** Lo que se echa en falta, si el hallazgo es que algo no existe. */
  readonly falta: Elemento | null;
}

/** Un capítulo del plan que todavía no tiene texto. */
export interface SinEscribir {
  readonly capitulo: IdCapitulo;
  readonly volumen: number;
  /** Dónde está su plan. */
  readonly archivo: string;
  readonly linea: number | null;
}

export interface Revision {
  readonly hallazgos: readonly Hallazgo[];
  readonly sinEscribir: readonly SinEscribir[];
}

/** El elemento que se escribe en cada archivo de datos, según su ruta. */
const ARCHIVOS: readonly (readonly [RegExp, (id: string) => Elemento])[] = [
  [/^contenido\/ontologia\/([^/]+)\.ts$/u, (id) => `termino:${id}`],
  [/^contenido\/mitos\/([^/]+)\.ts$/u, (id) => `mito:${Number(id)}`],
  [/^contenido\/ecuaciones\/([^/]+)\.ts$/u, (id) => `ecuacion:${id}`],
  [/^contenido\/secuencias\/([^/]+)\.ts$/u, (id) => `secuencia:${id}`],
  [/^contenido\/disecciones\/([^/]+)\.ts$/u, (id) => `diseccion:${id}`],
  [/^contenido\/laminas\/([^/]+)\//u, (id) => `lamina:${id}`],
  [/^src\/domain\/instrumentos\/([^/]+)\//u, (id) => `instrumento:${id}`],
  [/^rayosx\/([^/]+)\//u, (id) => `rayosx:${id}`],
];

/** El elemento que se escribe en un archivo; `null` si es un texto, un plan u otra cosa. */
function elementoDe(archivo: string): Elemento | null {
  for (const [patron, nombrar] of ARCHIVOS) {
    const id = patron.exec(archivo)?.[1];
    if (id !== undefined) return nombrar(id);
  }
  return null;
}

/** De qué capítulo es cada archivo: el que lo tiene en su plan o, si no está en ninguno, el que lo enseña. */
function crearRepartidor({ contenido, capitulos }: Lectura): (archivo: string) => IdCapitulo | null {
  const dueno = duenos(contenido.plan);
  const textos = new Map(capitulos.map(({ archivo, id }) => [archivo, id]));
  const queEnsena = new Map<Elemento, IdCapitulo>();
  for (const { id, aportado } of capitulos) {
    for (const { hacia } of aportado.conexiones) if (!queEnsena.has(hacia)) queEnsena.set(hacia, id);
  }
  return (archivo) => {
    const texto = textos.get(archivo) ?? /^ejemplos\/([^/]+)\//u.exec(archivo)?.[1];
    if (texto !== undefined) return texto;
    const elemento = elementoDe(archivo);
    return elemento === null ? null : (dueno.get(elemento) ?? queEnsena.get(elemento) ?? null);
  };
}

const conMayuscula = (frase: string): string => frase.charAt(0).toUpperCase() + frase.slice(1);

type SinCapitulo = Omit<Hallazgo, 'capitulo' | 'archivo'>;

const error = (linea: number | null, que: string, arreglo: string): SinCapitulo => ({
  clase: 'error',
  linea,
  que: conMayuscula(que),
  arreglo,
  falta: null,
});

/**
 * Enlaces a algo que no existe, uno por cada cosa que falta en cada archivo. De lo que falta en el plan de
 * un capítulo sin escribir solo se dicen las erratas: lo demás es que está sin escribir.
 */
function enlacesRotos(
  lectura: Lectura,
  capituloDe: (archivo: string) => IdCapitulo | null,
): readonly Hallazgo[] {
  const { contenido, capitulos, rotas, defectos } = lectura;
  const { elementos } = contenido.conexiones;
  const escritos = new Set(capitulos.map(({ id }) => id));
  const textos = new Set(capitulos.map(({ archivo }) => archivo));
  const previstos = duenos(contenido.plan);
  const juzgar = crearJuez({ plan: contenido.plan, elementos, escritos });
  // Un archivo mal escrito no se carga, y su defecto ya se dice: que falte lo suyo es la consecuencia.
  const sinCargar = new Set(defectos.map(({ archivo }) => elementoDe(archivo)));
  const dichas = new Set<string>();
  // Primero el texto: si algo falta en el texto y también en el plan, el aviso va a la línea del texto.
  const enOrden = [
    ...rotas.filter(({ archivo }) => textos.has(archivo)),
    ...rotas.filter(({ archivo }) => !textos.has(archivo)),
  ];
  return enOrden.flatMap(({ conexion, archivo, linea }): Hallazgo[] => {
    const { desde, hacia } = conexion;
    const falta = elementos.has(hacia) ? desde : hacia;
    if (sinCargar.has(falta)) return [];
    // Los términos que nadie construye ya los señala la comprobación de la lectura, en cada uso.
    if (textos.has(archivo) && claseDe(falta) === 'termino' && !previstos.has(falta)) return [];
    const delPlan = archivo.startsWith('contenido/plan/');
    const capitulo = delPlan ? desde.slice('capitulo:'.length) : capituloDe(archivo);
    const clave = `${capitulo ?? archivo} ${falta}`;
    if (dichas.has(clave)) return [];
    const juicio = juzgar(falta, capitulo);
    if (juicio === null) return [];
    if (delPlan && capitulo !== null && !escritos.has(capitulo) && juicio.clase !== 'error') return [];
    if (delPlan && capitulo !== null && !escritos.has(capitulo) && previstos.get(falta) === capitulo)
      return [];
    dichas.add(clave);
    return [
      {
        clase: juicio.clase,
        capitulo,
        archivo,
        linea,
        que: conMayuscula(juicio.que),
        arreglo:
          juicio.clase === 'en-espera'
            ? `Lo hará ${juicio.de ?? 'el equipo de los laboratorios'}`
            : juicio.arreglo,
        falta,
      },
    ];
  });
}

/** La mesa «lab02/orden», que está prevista y no está hecha. */
function enEsperaDeLaMesa(linea: number | null, mesa: IdMesa): SinCapitulo {
  const [laboratorio = '', nombre = ''] = mesa.split('/');
  return {
    clase: 'en-espera',
    linea,
    que: `Todavía no existe la mesa «${nombre}» de «${laboratorio}»`,
    arreglo: 'Lo hará el equipo de los laboratorios',
    falta: `laboratorio:${laboratorio}#${nombre}`,
  };
}

/**
 * Escenas que un capítulo pide a un laboratorio o a un instrumento que existe y no las tiene. Si son de una
 * mesa que la portada da por prevista, las hará otro.
 */
function escenasPerdidas({ apariciones }: CapituloLeido, registro: Registro): readonly SinCapitulo[] {
  return apariciones.flatMap(({ componente, atributos, linea }) => {
    const { id, escena } = atributos;
    if (typeof id !== 'string' || typeof escena !== 'string') return [];
    if (componente === 'Laboratorio' && esIdLaboratorio(id)) {
      const laboratorio = registro.laboratorios.get(id);
      const hallada = laboratorio === undefined ? null : buscarEscena(laboratorio, escena);
      if (hallada === null) return [];
      if ('prevista' in hallada) return [enEsperaDeLaMesa(linea, hallada.prevista)];
      return 'error' in hallada
        ? [error(linea, hallada.error, `Sus escenas están en src/domain/laboratorios/${id}/`)]
        : [];
    }
    if (componente === 'Instrumento' && esIdInstrumento(id)) {
      const instrumento = registro.instrumentos.get(id);
      const hallada = instrumento === undefined ? null : buscarEscenaDeInstrumento(instrumento, escena);
      return hallada !== null && 'error' in hallada
        ? [error(linea, hallada.error, `Sus escenas están en src/domain/instrumentos/${id}/`)]
        : [];
    }
    return [];
  });
}

/** Los enlaces que llaman a un capítulo por un título que no tiene. */
function crearRevisorDeTitulos({
  contenido,
  capitulos,
}: Lectura): (capitulo: CapituloLeido) => readonly SinCapitulo[] {
  const planeados = capitulosDe(contenido.plan);
  const titulos = new Map<IdCapitulo, Titulos>(
    planeados.map(({ id, titulo }) => [id, { titulo, apartados: [] }]),
  );
  for (const { id, secciones } of capitulos) {
    const suyos = titulos.get(id);
    if (suyos !== undefined) {
      titulos.set(id, { ...suyos, apartados: secciones.map(({ titulo }) => titulo) });
    }
  }
  // El plan habla de todo el libro aunque haya pocos capítulos escritos.
  const corrientes = palabrasCorrientes([
    ...capitulos.flatMap(({ prosa }) => prosa.map(({ texto }) => texto)),
    ...planeados.flatMap(({ pregunta, promesa, temas }) => [
      pregunta,
      promesa,
      ...temas.map(({ compromiso }) => compromiso),
    ]),
  ]);
  return ({ enlaces }) =>
    titulosAjenos(
      enlaces,
      (id) => titulos.get(id) ?? null,
      (palabra) => corrientes.has(palabra),
    ).map(({ capitulo, texto, titulo, linea }) =>
      error(
        linea,
        `«${texto}» no es el título de ${capitulo}, que se llama «${titulo}»`,
        `Escribe «${titulo}», o cuenta con tus palabras de qué va, en minúscula`,
      ),
    );
}

/** Cada cita a una obra repetida en la biblioteca: la página está en la original. */
function copiasCitadas(
  { copias }: Lectura,
  original: (elemento: Elemento) => Elemento | null,
): readonly (SinCapitulo & { readonly archivo: string })[] {
  return copias.map(({ conexion: { hacia }, archivo, linea }) => {
    const [copia = '', buena = ''] = [hacia, original(hacia) ?? hacia].map((una) =>
      una.slice('recurso:'.length),
    );
    return {
      ...error(
        linea,
        `«${copia}» es una copia de «${buena}», y la obra tiene su página en la original`,
        `Cámbialo por «${buena}» en todo el archivo`,
      ),
      archivo,
    };
  });
}

const PARA_SEGUIR: Readonly<Record<Sentido, readonly [string, string]>> = {
  ascendente: [
    'desde este capítulo no se puede subir hacia la historia',
    'Cita una obra con <F>, cuenta un hito con <Hito> o desmiente un mito con <Mito>',
  ],
  descendente: [
    'desde este capítulo no se puede bajar hacia la máquina',
    'Enseña un programa con <Codigo>, una lámina, unos rayos X o un instrumento',
  ],
};

/** Los sentidos de lectura en los que un capítulo no lleva a ninguna parte (ADR 0015). */
function sinSalida({ aportado }: CapituloLeido): readonly SinCapitulo[] {
  const abiertos = new Set(aportado.conexiones.map(({ hacia }) => sentidoDe(hacia)));
  return SENTIDOS.filter((sentido) => !abiertos.has(sentido)).map((sentido) =>
    error(null, ...PARA_SEGUIR[sentido]),
  );
}

/** Lo que `defectosDeLaminas` dice de una lámina que aún no existe ya sale como enlace roto, con su línea. */
const ES_UN_ENLACE_ROTO = /, que no (?:existe|está en \S+)$/u;

/** Piezas sin explicar, relaciones imposibles y láminas que se contienen unas a otras. */
function dibujosIncompletos({
  contenido,
  fuentes,
}: Lectura): readonly (SinCapitulo & { readonly archivo: string })[] {
  /** El mensaje nombra la pieza entre comillas, y la pieza está escrita en alguna línea del archivo. */
  const situar = (archivo: string, que: string, arreglo: string) => {
    const pieza = /«([^»]+)»/u.exec(que)?.[1];
    const linea = pieza === undefined ? null : lineaQueNombra(fuentes.get(archivo) ?? '', `pieza:${pieza}`);
    return { ...error(linea, que, arreglo), archivo };
  };
  const deLamina = (id: string): string => `contenido/laminas/${id}/lamina.ts`;
  const completar =
    'Complétala: qué es cada pieza, por qué existe, con qué se relaciona y qué recorrido cuenta';
  const laminas = [...contenido.laminas.values()];
  return [
    ...laminas.flatMap((lamina) =>
      defectosDeAnatomia(lamina).map((que) => situar(deLamina(lamina.id), que, completar)),
    ),
    ...[...contenido.disecciones.values()].flatMap((diseccion) =>
      defectosDeAnatomia(diseccion).map((que) =>
        situar(`contenido/disecciones/${diseccion.id}.ts`, que, completar),
      ),
    ),
    ...defectosDeLaminas(laminas)
      .filter((que) => !ES_UN_ENLACE_ROTO.test(que))
      .map((que) =>
        situar(
          deLamina(/lam-[a-z0-9-]+/u.exec(que)?.[0] ?? ''),
          que,
          'Revisa con qué láminas se une y cuáles abre',
        ),
      ),
  ];
}

/** Un vecino o un enlace que no existe ya sale como enlace roto, que sabe además si lo va a escribir otro. */
const ES_UN_TERMINO_QUE_FALTA = 'que no es ningún término.';

/** Términos sin definición, sin frontera, con una marca mal escrita o con un vecino repetido. */
function terminosIncompletos({
  contenido,
  fuentes,
}: Lectura): readonly (SinCapitulo & { readonly archivo: string })[] {
  return [...contenido.terminos.values()].flatMap((termino) => {
    const archivo = `contenido/ontologia/${termino.id}.ts`;
    const localizar = crearLocalizador(fuentes.get(archivo) ?? '');
    return defectosDeTerminos([termino], () => true)
      .filter((que) => !que.endsWith(ES_UN_TERMINO_QUE_FALTA))
      .map((que) => {
        const [, campo] = /su (necesidad|definici[oó]n|frontera)/u.exec(que) ?? [];
        const linea = localizar([campo?.replace('ó', 'o') ?? 'id']);
        return {
          ...error(linea, que.replace(/\.$/u, ''), 'Complétalo: es lo que lee quien abre su ficha'),
          archivo,
        };
      });
  });
}

/** Cómo se puede escribir un término. De uno sin ficha solo se sabe su identificador, que va sin tildes. */
function nombresDe(id: IdTermino, { terminos }: Lectura['contenido']): NombresDeTermino {
  const ficha = terminos.get(id);
  return {
    id,
    nombres: ficha === undefined ? [id.replaceAll('-', ' ')] : [ficha.nombre, ...ficha.variantes],
  };
}

/** Por archivo y, dentro de él, por línea. */
export const porSitio = (uno: Hallazgo, otro: Hallazgo): number =>
  uno.archivo === otro.archivo ? (uno.linea ?? 0) - (otro.linea ?? 0) : uno.archivo < otro.archivo ? -1 : 1;

/**
 * Las obras añadidas que nadie cita, y las que pide un capítulo que no existe. Mientras el capítulo que la pide esté
 * sin escribir, la obra espera por él.
 */
function anadidasSinCitar(
  { contenido, capitulos }: Lectura,
  recursos: Biblioteca['recursos'],
): readonly Hallazgo[] {
  const previstos = new Set(capitulosDe(contenido.plan).map(({ id }) => id));
  const escritos = new Set(capitulos.map(({ id }) => id));
  return [...recursos.values()].flatMap(({ id, anadida }): readonly Hallazgo[] => {
    if (anadida === undefined) return [];
    const archivo = `datos/anadidas/${id}.json`;
    const perdidos = anadida.capitulos.filter((capitulo) => !previstos.has(capitulo));
    if (perdidos.length > 0)
      return perdidos.map((capitulo) => ({
        ...error(null, `La pide «${capitulo}», que no es ningún capítulo`, 'Corrige su lista «chapters»'),
        archivo,
        capitulo: null,
      }));
    if (contenido.conexiones.llegan(`recurso:${id}`).length > 0) return [];
    const espera = anadida.capitulos.find((capitulo) => !escritos.has(capitulo));
    if (espera !== undefined)
      return [
        {
          clase: 'en-espera',
          capitulo: espera,
          archivo,
          linea: null,
          que: `Nadie cita todavía «${id}»`,
          arreglo: `Hay que citarla al escribir ${espera}`,
          falta: `recurso:${id}`,
        },
      ];
    return [{ ...error(null, `Nadie cita «${id}»`, 'Cítala, o borra su archivo'), archivo, capitulo: null }];
  });
}

/**
 * `elegidos` son los capítulos que interesan, o `null` si son todos. De los demás no se busca qué términos nombran sin
 * enlazar: es un consejo para quien los escribe, y buscarlo en todo el libro es media revisión.
 */
export function revisarContenido(
  lectura: Lectura,
  { recursos }: Pick<Biblioteca, 'recursos'>,
  { elegidos = null }: { readonly elegidos?: ReadonlySet<string> | null } = {},
): Revision {
  const { contenido, capitulos, defectos, planes, registro } = lectura;
  const capituloDe = crearRepartidor(lectura);
  const originales = new Map<Elemento, Elemento>(
    [...recursos.values()].flatMap(({ id, copiaDe }) =>
      copiaDe === null ? [] : [[`recurso:${id}`, `recurso:${copiaDe}`] as const],
    ),
  );
  const original = (elemento: Elemento): Elemento | null => originales.get(elemento) ?? null;
  // De un capítulo que no se puede leer ya se dice por qué. Para los demás cuenta como uno sin escribir: si
  // no, cada término que construye saldría como un hueco en todos los que lo usan.
  const legibles = capitulos.filter(({ legible }) => legible);
  const buscar = crearVocabulario(
    capitulosDe(contenido.plan).flatMap(({ terminos }) => terminos.map((id) => nombresDe(id, contenido))),
  );
  const interesa = (id: IdCapitulo): boolean => elegidos?.has(id) ?? true;
  const textos = legibles.map((capitulo) => ({
    capitulo,
    ...situarTexto(capitulo, original, interesa(capitulo.id) ? buscar : undefined),
  }));
  const leida = revisarLectura(
    contenido.plan,
    textos.map(({ texto }) => texto),
  );

  const deQuien = duenos(contenido.plan);
  const revisarTitulos = crearRevisorDeTitulos(lectura);
  const hallazgos: Hallazgo[] = [
    ...defectos.map(({ archivo, linea, que, arreglo }) => ({
      ...error(linea, que, arreglo),
      archivo,
      capitulo: capituloDe(archivo),
    })),
    ...enlacesRotos(lectura, capituloDe),
    ...anadidasSinCitar(lectura, recursos),
    ...[
      ...copiasCitadas(lectura, original),
      ...terminosIncompletos(lectura),
      ...dibujosIncompletos(lectura),
    ].map((uno) => ({
      ...uno,
      capitulo: capituloDe(uno.archivo),
    })),
    ...textos.flatMap(({ capitulo, texto, lineaDe }) =>
      [
        ...leida.huecos
          .filter((hueco) => hueco.capitulo === capitulo.id)
          .flatMap(({ que, arreglo, donde }): SinCapitulo[] => {
            const linea = lineaDe(donde);
            const uso = donde.en === 'uso' ? texto.usos[donde.indice] : undefined;
            if (uso?.clase !== 'nombra') return [error(linea, que, arreglo)];
            const { termino, palabra } = uso;
            const responsable = deQuien.get(`termino:${termino ?? ''}`);
            // Un capítulo puede nombrar en su introducción lo que él mismo va a construir.
            if (termino === null || responsable === undefined || responsable === capitulo.id) return [];
            const consejo = error(
              linea,
              `«${palabra}» va sin enlazar y lo explica más adelante ${responsable}`,
              `<T id="${termino}" adelanto="…">${palabra}</T>`,
            );
            return [{ ...consejo, clase: 'repasar' }];
          }),
        ...escenasPerdidas(capitulo, registro),
        ...revisarTitulos(capitulo),
        ...sinSalida(capitulo),
      ].map((uno) => ({ ...uno, archivo: capitulo.archivo, capitulo: capitulo.id })),
    ),
  ];

  const conTexto = new Set(capitulos.map(({ id }) => id));
  const pendientes = new Set(leida.pendientes.filter((id) => !conTexto.has(id)));
  const sinEscribir = contenido.plan.flatMap((volumen) => {
    const plan = planes.get(volumen.numero);
    const localizar = plan === undefined ? null : crearLocalizador(plan.fuente, plan.exportacion);
    return volumen.capitulos.flatMap(({ id }, indice): SinEscribir[] =>
      pendientes.has(id)
        ? [
            {
              capitulo: id,
              volumen: volumen.numero,
              archivo: plan?.archivo ?? '',
              linea: localizar?.(['capitulos', indice, 'id']) ?? null,
            },
          ]
        : [],
    );
  });
  return { hallazgos: hallazgos.sort(porSitio), sinEscribir };
}

/** Lo que hay que haber leído antes de un capítulo y lo que él deja leer, término a término. */
export interface LugarEnElMapa {
  readonly capitulo: IdCapitulo;
  readonly necesita: readonly { readonly capitulo: IdCapitulo; readonly terminos: readonly string[] }[];
  readonly abre: readonly { readonly capitulo: IdCapitulo; readonly terminos: readonly string[] }[];
}

/** El mapa de los capítulos escritos, en el orden del plan. Uno sin escribir sale si otro lo necesita. */
export function mapaDeDependencias({ contenido, capitulos }: Lectura): readonly LugarEnElMapa[] {
  const todas = dependencias(
    contenido.plan,
    capitulos.map((capitulo) => situarTexto(capitulo, () => null).texto),
  );
  const escritos = new Set(capitulos.map(({ id }) => id));
  return capitulosDe(contenido.plan)
    .map(({ id }) => ({
      capitulo: id,
      necesita: todas
        .filter(({ capitulo }) => capitulo === id)
        .map(({ necesita, terminos }) => ({ capitulo: necesita, terminos })),
      abre: todas
        .filter(({ necesita }) => necesita === id)
        .map(({ capitulo, terminos }) => ({ capitulo, terminos })),
    }))
    .filter(({ capitulo, abre }) => escritos.has(capitulo) || abre.length > 0);
}
