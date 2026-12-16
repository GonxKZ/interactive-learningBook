/**
 * El arnés de pruebas de las mesas, sin azar: todo lo que se puede comprobar de una mesa leyendo su
 * ficha y recorriendo sus escenas. `_pruebas/arnes.ts` lo completa con historias al azar.
 *
 * Cada defecto dice qué regla del contrato se incumple, dónde ha aparecido y qué pasa, con las palabras
 * que el lector vería. Un mismo defecto se cuenta una vez, en el primer sitio en que aparece, y de cada
 * regla se cuentan tres como mucho.
 */
import { esIdInstrumento, esIdMesa, esNombreEstable } from '#dominio/compartido/identificadores.ts';
import type { IdPieza, IdRecurso } from '#dominio/compartido/identificadores.ts';
import { escenaComparada } from '#dominio/laboratorios/nucleo/historias.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Escenario, Finales, Mesa, PiezaViva, Prediccion } from '#dominio/laboratorios/nucleo/motor.ts';
import { claveDe, congelar, copiar, defectosDeDatoPlano } from './datos.ts';
import { MAXIMO_DE_ESTADOS } from './limites.ts';
import { responderEscena } from './respuestas.ts';
import { faltasDeTexto } from './texto.ts';
import type { FormaDeTexto } from './texto.ts';

export type Regla =
  | 'ficha'
  | 'escenario'
  | 'dato-plano'
  | 'totalidad'
  | 'determinismo'
  | 'inmutabilidad'
  | 'sucesos'
  | 'narracion'
  | 'descripcion'
  | 'invariante'
  | 'anatomia'
  | 'identidad'
  | 'alternativas'
  | 'reloj'
  | 'prediccion';

export interface Defecto {
  readonly regla: Regla;
  /** Dónde ha aparecido: «ficha», «escena «dos-hilos», paso 3». */
  readonly donde: string;
  readonly mensaje: string;
}

export interface OpcionesDeRevision {
  /** Estados distintos de cada escena que se revisan con todo detalle. Por omisión, 300. */
  readonly estados?: number;
  /**
   * Estados distintos que se miran como mucho al comprobar los invariantes de cada historia.
   * Por omisión, `MAXIMO_DE_ESTADOS` (10 000), o `estados` si es mayor.
   */
  readonly limite?: number;
  /**
   * Si es verdadero, se señala como defecto cualquier historia cuyo espacio alcanzable supere `limite`,
   * para que una mesa pueda exigir que los invariantes se comprueben en todos sus estados.
   */
  readonly espacioCompleto?: boolean;
  /**
   * Identificadores de las obras del catálogo. Si se entrega, el arnés comprueba que todas las citas
   * de la ficha y de las piezas existan en el catálogo.
   */
  readonly recursos?: ReadonlySet<IdRecurso>;
}

/** Cómo sigue una historia en una prueba al azar. Los índices se toman en módulo, así que todos valen. */
export type Decision<Accion> =
  | { readonly tipo: 'piloto' }
  | { readonly tipo: 'alternativa'; readonly indice: number }
  /** Una acción que ya ha aparecido antes en cualquier escena: así se prueba fuera de su momento. */
  | { readonly tipo: 'conocida'; readonly indice: number }
  | { readonly tipo: 'propia'; readonly accion: Accion };

const ESTADOS_EN_DETALLE = 300;
/** Acciones distintas, de las ya vistas, que se guardan para probarlas fuera de su momento. */
const ACCIONES_CONOCIDAS = 24;
/** De esas, cuántas se prueban en cada estado al recorrer una escena, por turnos. */
const CONOCIDAS_POR_ESTADO = 3;
/** Defectos de una misma regla que se cuentan: los demás suelen ser el mismo con otras palabras. */
const DEFECTOS_POR_REGLA = 3;
/** Mismo patrón que las piezas de las láminas (`src/domain/anatomia/defectos.ts`). */
const PATRON_DE_PIEZA = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/u;

type Anatomia = ReadonlyMap<IdPieza, PiezaViva>;
type Donde = string | (() => string);

const sitioDe = (donde: Donde): string => (typeof donde === 'function' ? donde() : donde);

/** Una historia que se revisa: la de una escena o la otra de su comparación, con el nombre de su sitio. */
interface HistoriaRevisable<Configuracion, Estado, Accion> {
  readonly escenario: Escenario<Configuracion, Estado, Accion>;
  /** «escena «sb»» o, si compara, «escena «sb», historia «Sin búfer»». */
  readonly lugar: string;
  /** Los fotogramas son pasos de la historia de la escena; la otra se enseña a su lado. */
  readonly conFotogramas: boolean;
}

type HistoriasRevisables<Configuracion, Estado, Accion> = readonly [
  HistoriaRevisable<Configuracion, Estado, Accion>,
  ...HistoriaRevisable<Configuracion, Estado, Accion>[],
];

function historiasDe<Configuracion, Estado, Accion>(
  escenario: Escenario<Configuracion, Estado, Accion>,
): HistoriasRevisables<Configuracion, Estado, Accion> {
  const lugar = `escena «${escenario.id}»`;
  const { comparar } = escenario;
  const comparada = escenaComparada(escenario);
  if (comparar === undefined || comparada === null) return [{ escenario, lugar, conFotogramas: true }];
  const [suya, otra] = comparar.rotulos;
  return [
    { escenario, lugar: `${lugar}, historia «${suya}»`, conFotogramas: true },
    { escenario: comparada, lugar: `${lugar}, historia «${otra}»`, conFotogramas: false },
  ];
}

type Intento<Valor> =
  { readonly ok: true; readonly valor: Valor } | { readonly ok: false; readonly error: unknown };

function intentar<Valor>(hacer: () => Valor): Intento<Valor> {
  try {
    return { ok: true, valor: hacer() };
  } catch (error) {
    return { ok: false, error };
  }
}

const mensajeDe = (error: unknown): string => (error instanceof Error ? error.message : String(error));
const esEscrituraProhibida = (error: unknown): boolean =>
  error instanceof TypeError && /read.only|not extensible|Cannot delete|Cannot assign/iu.test(error.message);

const esPlano = (dato: unknown): boolean => defectosDeDatoPlano(dato, 'dato').length === 0;

/** Envuelve un objeto o una lista para detectar si una función llega a leer algo de él. */
function vigilarLectura<Objetivo extends object>(
  objetivo: Objetivo,
): { readonly valor: Objetivo; readonly leido: () => boolean } {
  let vio = false;
  const valor = new Proxy(objetivo, {
    get(blanco, propiedad, receptor): unknown {
      vio = true;
      return Reflect.get(blanco, propiedad, receptor);
    },
    has(blanco, propiedad): boolean {
      vio = true;
      return Reflect.has(blanco, propiedad);
    },
    ownKeys(blanco): (string | symbol)[] {
      vio = true;
      return Reflect.ownKeys(blanco);
    },
  });
  return { valor, leido: () => vio };
}

/** Si volver a preguntar da lo mismo. Lo que no es un dato plano ya tiene su propio defecto. */
function mismaRespuesta(primera: unknown, otraVez: () => unknown): boolean {
  const segunda = intentar(otraVez);
  if (!segunda.ok) return false;
  if (!esPlano(primera) || !esPlano(segunda.valor)) return true;
  return claveDe(primera) === claveDe(segunda.valor);
}

/** Lo que una mesa necesita para revisarse: sus defectos, sin repetir, y la memoria de lo ya visto. */
function crearRevisor<Configuracion, Estado, Accion, Suceso>(
  mesa: Mesa<Configuracion, Estado, Accion, Suceso>,
  recursos?: ReadonlySet<IdRecurso>,
) {
  const { motor, ficha } = mesa;
  const defectos: Defecto[] = [];
  const anotados = new Set<string>();
  const porRegla = new Map<Regla, number>();
  const claves = new WeakMap<object, string>();
  const faltas = new Map<string, readonly string[]>();
  const conocidas: Accion[] = [];
  const clavesConocidas = new Set<string>();
  let algunInvarianteRoto = false;

  const anotar = (regla: Regla, donde: Donde, mensaje: string): void => {
    const clave = `${regla}\u0000${mensaje}`;
    if (anotados.has(clave)) return;
    anotados.add(clave);
    const cuantos = porRegla.get(regla) ?? 0;
    porRegla.set(regla, cuantos + 1);
    if (cuantos < DEFECTOS_POR_REGLA) defectos.push({ regla, donde: sitioDe(donde), mensaje });
  };

  /** Clave de un dato congelado, que no puede cambiar: se calcula una vez. */
  const claveFija = (dato: unknown): string => {
    if (typeof dato !== 'object' || dato === null) return claveDe(dato);
    let clave = claves.get(dato);
    if (clave === undefined) {
      clave = claveDe(dato);
      claves.set(dato, clave);
    }
    return clave;
  };

  const revisarTexto = (
    regla: Regla,
    donde: Donde,
    sujeto: string,
    texto: string,
    forma: FormaDeTexto,
  ): void => {
    const clave = `${forma}\u0000${texto}`;
    let suyas = faltas.get(clave);
    if (suyas === undefined) {
      suyas = faltasDeTexto(texto, forma);
      faltas.set(clave, suyas);
    }
    for (const falta of suyas) anotar(regla, donde, `${sujeto} ${falta}`);
  };

  const revisarCita = (regla: Regla, donde: Donde, sujeto: string, recurso: IdRecurso): void => {
    if (recursos !== undefined && recurso.trim() !== '' && !recursos.has(recurso)) {
      anotar(regla, donde, `${sujeto} cita «${recurso}», que no existe en el catálogo`);
    }
  };

  /** Ejecuta una función del motor; si lanza, lo anota y devuelve `undefined`. */
  const llamar = <Valor>(donde: Donde, que: string, hacer: () => Valor): Valor | undefined => {
    const intento = intentar(hacer);
    if (intento.ok) return intento.valor;
    if (esEscrituraProhibida(intento.error)) {
      anotar('inmutabilidad', donde, `${que} modifica lo que recibe: ${mensajeDe(intento.error)}`);
    } else {
      anotar('totalidad', donde, `${que} lanza un error: ${mensajeDe(intento.error)}`);
    }
    return undefined;
  };

  const describir = (donde: Donde, accion: Accion, estado: Estado): string => {
    const descripcion = llamar(donde, 'describir', () => motor.describir(accion, estado));
    if (descripcion === undefined) return esPlano(accion) ? claveDe(accion) : 'una acción';
    if (!mismaRespuesta(descripcion, () => motor.describir(accion, estado))) {
      anotar('determinismo', donde, 'describir da dos respuestas distintas para el mismo estado');
    }
    revisarTexto('descripcion', donde, `La descripción «${descripcion}»`, descripcion, 'rotulo');
    return descripcion;
  };

  const recordar = (accion: Accion): void => {
    if (conocidas.length >= ACCIONES_CONOCIDAS || !esPlano(accion)) return;
    const clave = claveDe(accion);
    if (clavesConocidas.has(clave)) return;
    clavesConocidas.add(clave);
    conocidas.push(congelar(copiar(accion)));
  };

  /** Invariantes, en un solo estado. Devuelve cuáles no se exigían y cuáles de esos estaban rotos. */
  const revisarInvariantes = (
    donde: Donde,
    estado: Estado,
    noExigidos: Set<string>,
    rotos: Set<string>,
    comprobarDeterminismo = false,
  ): void => {
    for (const { nombre, seCumple, exigible } of motor.invariantes) {
      const seExige =
        exigible === undefined ? true : llamar(donde, `El invariante «${nombre}»`, () => exigible(estado));
      if (
        comprobarDeterminismo &&
        exigible !== undefined &&
        seExige !== undefined &&
        !mismaRespuesta(seExige, () => exigible(estado))
      ) {
        anotar(
          'determinismo',
          donde,
          `El invariante «${nombre}» da dos respuestas distintas sobre si se exige`,
        );
      }
      const cumple = llamar(donde, `El invariante «${nombre}»`, () => seCumple(estado));
      if (comprobarDeterminismo && cumple !== undefined && !mismaRespuesta(cumple, () => seCumple(estado))) {
        anotar(
          'determinismo',
          donde,
          `El invariante «${nombre}» da dos respuestas distintas para el mismo estado`,
        );
      }
      if (seExige === false) noExigidos.add(nombre);
      if (cumple !== false) continue;
      algunInvarianteRoto = true;
      if (seExige === false) rotos.add(nombre);
      else anotar('invariante', donde, `Se incumple «${nombre}»`);
    }
  };

  const revisarPieza = (donde: Donde, pieza: PiezaViva): void => {
    const { id } = pieza;
    revisarTexto('anatomia', donde, `El nombre de «${id}»`, pieza.nombre, 'rotulo');
    revisarTexto('anatomia', donde, `El valor de «${id}»`, pieza.valor, 'valor');
    revisarTexto('anatomia', donde, `La explicación de «${id}»`, pieza.explicacion, 'frase');
    if (pieza.cita !== undefined) revisarCita('anatomia', donde, `La ficha de «${id}»`, pieza.cita.recurso);
    for (const cifra of pieza.cifras ?? []) {
      if (cifra.cita !== undefined) {
        revisarCita('anatomia', donde, `La cifra «${cifra.nombre}» de «${id}»`, cifra.cita.recurso);
      }
    }
  };

  /** Recorre las piezas desde las de primer nivel y comprueba que el árbol está cerrado. */
  const revisarAnatomia = (donde: Donde, estado: Estado): Anatomia | undefined => {
    const raices = llamar(donde, 'piezas', () => motor.piezas(estado));
    if (raices === undefined) return undefined;
    if (!mismaRespuesta(raices, () => motor.piezas(estado))) {
      anotar('determinismo', donde, 'piezas da dos respuestas distintas para el mismo estado');
    }
    const anatomia = new Map<IdPieza, PiezaViva>();
    const pendientes: [IdPieza, IdPieza | null][] = raices.map((id) => [id, null]);
    for (let siguiente = pendientes.shift(); siguiente !== undefined; siguiente = pendientes.shift()) {
      const [id, padre] = siguiente;
      const dondeEsta = padre === null ? 'una pieza de primer nivel' : `parte de «${padre}»`;
      if (!PATRON_DE_PIEZA.test(id)) {
        anotar(
          'anatomia',
          donde,
          `«${id}» no es un identificador de pieza: minúsculas, cifras, guiones y barras`,
        );
      }
      if (anatomia.has(id)) {
        anotar('anatomia', donde, `«${id}» aparece dos veces: como ${dondeEsta} y antes en otro sitio`);
        continue;
      }
      const pieza = llamar(donde, `examinar «${id}»`, () => motor.examinar(estado, id));
      if (pieza === undefined) continue;
      if (!mismaRespuesta(pieza, () => motor.examinar(estado, id))) {
        anotar('determinismo', donde, `examinar «${id}» da dos respuestas distintas para el mismo estado`);
      }
      if (pieza === null) {
        anotar('anatomia', donde, `«${id}» es ${dondeEsta}, pero examinar dice que no existe`);
        continue;
      }
      if (pieza.id !== id)
        anotar('anatomia', donde, `Al examinar «${id}» sale una pieza que dice ser «${pieza.id}»`);
      if (pieza.padre !== padre) {
        anotar(
          'anatomia',
          donde,
          padre === null
            ? `«${id}» es de primer nivel, pero dice que su padre es «${pieza.padre ?? ''}»`
            : `«${id}» es parte de «${padre}», pero no dice que «${padre}» sea su padre`,
        );
      }
      anatomia.set(id, pieza);
      revisarPieza(donde, pieza);
      for (const parte of pieza.partes) pendientes.push([parte, id]);
    }
    for (const pieza of anatomia.values()) {
      for (const relacion of pieza.relaciones) {
        const sujeto = `La relación de «${pieza.id}» con «${relacion.hacia}»`;
        if (relacion.enLamina === undefined && !anatomia.has(relacion.hacia)) {
          anotar('anatomia', donde, `${sujeto} lleva a una pieza que no existe`);
        }
        revisarTexto('anatomia', donde, sujeto, relacion.explicacion, 'frase');
        if (relacion.cita !== undefined) revisarCita('anatomia', donde, sujeto, relacion.cita.recurso);
        const { matiz } = relacion;
        if (
          matiz !== undefined &&
          !(ficha.matices ?? []).some((uno) => uno.id === matiz && uno.verbo === relacion.tipo)
        ) {
          anotar(
            'anatomia',
            donde,
            `${sujeto} usa el matiz «${matiz}», que la ficha no declara para «${relacion.tipo}»`,
          );
        }
      }
    }
    return anatomia;
  };

  /** Lo que se comprueba de cada estado alcanzado. */
  const revisarEstado = (
    donde: Donde,
    estado: Estado,
    noExigidos: Set<string>,
    rotos: Set<string>,
  ): Anatomia | undefined => {
    for (const defecto of defectosDeDatoPlano(estado, 'estado')) anotar('dato-plano', donde, defecto);
    revisarInvariantes(donde, estado, noExigidos, rotos, true);
    return revisarAnatomia(donde, estado);
  };

  /** Lo que podría pasar ahora, comprobando que `siguiente` y `alternativas` dicen lo mismo. */
  const posibles = (
    donde: Donde,
    estado: Estado,
  ): { siguiente: Accion | null; alternativas: readonly Accion[] } => {
    const propuesta = llamar(donde, 'siguiente', () => motor.siguiente(estado));
    if (propuesta !== undefined && !mismaRespuesta(propuesta, () => motor.siguiente(estado))) {
      anotar('determinismo', donde, 'siguiente da dos respuestas distintas para el mismo estado');
    }
    const siguiente = propuesta ?? null;
    const { alternativas } = motor;
    if (alternativas === undefined) return { siguiente, alternativas: siguiente === null ? [] : [siguiente] };
    const devueltas = llamar(donde, 'alternativas', () => alternativas(estado));
    if (devueltas !== undefined && !mismaRespuesta(devueltas, () => alternativas(estado))) {
      anotar('determinismo', donde, 'alternativas da dos respuestas distintas para el mismo estado');
    }
    const todas = devueltas ?? [];
    const planas = todas.filter((accion) => esPlano(accion));
    if (planas.length !== todas.length) {
      anotar('dato-plano', donde, 'Alguna de las alternativas no es un dato plano');
      return { siguiente, alternativas: planas };
    }
    const claves = planas.map((accion) => claveDe(accion));
    const porDescripcion = new Map<string, string>();
    claves.forEach((clave, posicion) => {
      const accion = planas[posicion];
      if (accion === undefined) return;
      const texto = describir(donde, accion, estado);
      if (claves.indexOf(clave) !== posicion) {
        anotar('alternativas', donde, `Las alternativas repiten «${texto}»`);
        return;
      }
      const primeraClave = porDescripcion.get(texto);
      if (primeraClave !== undefined) {
        anotar(
          'descripcion',
          donde,
          `Las alternativas «${primeraClave}» y «${clave}» se describen igual («${texto}»): el lector no sabría cuál elige`,
        );
      } else {
        porDescripcion.set(texto, clave);
      }
    });
    const primera = planas[0];
    if (siguiente === null && primera !== undefined) {
      anotar(
        'alternativas',
        donde,
        `siguiente da la historia por terminada, pero quedan alternativas, como «${describir(donde, primera, estado)}»`,
      );
    } else if (siguiente !== null && primera === undefined) {
      anotar(
        'alternativas',
        donde,
        `siguiente propone «${describir(donde, siguiente, estado)}», pero no queda ninguna alternativa`,
      );
    } else if (siguiente !== null && esPlano(siguiente) && !claves.includes(claveDe(siguiente))) {
      anotar(
        'alternativas',
        donde,
        `siguiente propone «${describir(donde, siguiente, estado)}», que no está entre las alternativas`,
      );
    }
    return { siguiente, alternativas: planas };
  };

  const revisarReloj = (donde: Donde, descripcion: string, antes: Estado, despues: Estado): void => {
    const { reloj } = motor;
    if (reloj === undefined) return;
    const desde = llamar(donde, 'El reloj', () => reloj.momento(antes));
    if (desde === undefined) return;
    if (!mismaRespuesta(desde, () => reloj.momento(antes))) {
      anotar('determinismo', donde, 'El reloj da dos respuestas distintas para el mismo estado');
      return;
    }
    const hasta = llamar(donde, 'El reloj', () => reloj.momento(despues));
    if (hasta === undefined) return;
    if (!mismaRespuesta(hasta, () => reloj.momento(despues))) {
      anotar('determinismo', donde, 'El reloj da dos respuestas distintas para el mismo estado');
      return;
    }
    const raro = [desde, hasta].find((momento) => !Number.isFinite(momento));
    if (raro !== undefined) {
      anotar('reloj', donde, `Con «${descripcion}», el reloj da un momento que no es un número: ${raro}`);
      return;
    }
    const leido = llamar(donde, 'El reloj', () => reloj.describir(hasta));
    if (leido !== undefined) {
      if (!mismaRespuesta(leido, () => reloj.describir(hasta))) {
        anotar(
          'determinismo',
          donde,
          'La lectura del reloj da dos respuestas distintas para el mismo momento',
        );
      }
      revisarTexto('reloj', donde, `El momento «${leido}»`, leido, 'nombre');
    }
    if (hasta < desde)
      anotar('reloj', donde, `Con «${descripcion}», el reloj retrocede de ${desde} a ${hasta}`);
  };

  const revisarIdentidad = (donde: Donde, descripcion: string, antes: Anatomia, despues: Anatomia): void => {
    const nuevas = [...despues.values()].filter(({ id }) => !antes.has(id));
    for (const vieja of antes.values()) {
      if (despues.has(vieja.id)) continue;
      const parecida = nuevas.find(({ nombre }) => nombre === vieja.nombre);
      if (parecida === undefined) continue;
      anotar(
        'identidad',
        donde,
        `Con «${descripcion}» desaparece «${vieja.id}» y aparece «${parecida.id}», que también se llama «${vieja.nombre}». ` +
          'Si es la misma pieza, conserva su identificador; si no, dales nombres que las distingan',
      );
    }
  };

  /**
   * Aplica una acción y comprueba el paso: totalidad, determinismo, que no toca lo que recibe, sucesos,
   * narraciones, reloj y, si se conocen las piezas de antes, identidad. Devuelve el estado siguiente.
   */
  const revisarPaso = (
    donde: Donde,
    estado: Estado,
    accion: Accion,
    antes: Anatomia | undefined,
    revisarDespues: (siguiente: Estado) => Anatomia | undefined,
  ):
    | { readonly estado: Estado; readonly sucesos: readonly Suceso[]; readonly descripcion: string }
    | undefined => {
    for (const defecto of defectosDeDatoPlano(accion, 'accion')) anotar('dato-plano', donde, defecto);
    recordar(accion);
    const descripcion = describir(donde, accion, estado);
    const recibida = congelar(accion);
    const transicion = llamar(donde, `reducir, con «${descripcion}»,`, () => motor.reducir(estado, recibida));
    if (transicion === undefined) return undefined;
    const { estado: siguiente, sucesos } = transicion;
    for (const defecto of defectosDeDatoPlano(sucesos, 'sucesos')) anotar('dato-plano', donde, defecto);
    congelar(transicion);
    if (esPlano(estado) && esPlano(accion) && esPlano(siguiente) && esPlano(sucesos)) {
      const [copiaDelEstado, copiaDeLaAccion] = [copiar(estado), copiar(accion)];
      const otra = intentar(() => motor.reducir(copiaDelEstado, copiaDeLaAccion));
      if (claveDe(copiaDelEstado) !== claveFija(estado) || claveDe(copiaDeLaAccion) !== claveFija(accion)) {
        anotar('inmutabilidad', donde, `Con «${descripcion}», reducir ha cambiado el estado que recibió`);
      } else if (
        !otra.ok ||
        claveDe(otra.valor.estado) !== claveFija(siguiente) ||
        claveDe(otra.valor.sucesos) !== claveFija(sucesos)
      ) {
        anotar(
          'determinismo',
          donde,
          `Con «${descripcion}», reducir da dos resultados distintos para el mismo estado`,
        );
      }
    }
    if (sucesos.length === 0) {
      anotar(
        'sucesos',
        donde,
        `«${descripcion}» no produce ningún suceso: hasta una acción que no procede tiene que contar por qué`,
      );
    }
    const despues = revisarDespues(siguiente);
    const citadas = new Set<IdPieza>();
    sucesos.forEach((suceso, posicion) => {
      const sujeto = `La narración del suceso ${posicion + 1} de «${descripcion}»`;
      const narracion = llamar(donde, sujeto, () => motor.narrar(suceso));
      if (narracion === undefined) return;
      if (!mismaRespuesta(narracion, () => motor.narrar(suceso))) {
        anotar('determinismo', donde, `${sujeto} cambia de una vez a otra`);
      }
      revisarTexto('narracion', donde, sujeto, narracion.texto, 'frase');
      if (antes === undefined || despues === undefined) return;
      for (const pieza of narracion.piezas ?? []) {
        citadas.add(pieza);
        if (!antes.has(pieza) && !despues.has(pieza)) {
          anotar('narracion', donde, `${sujeto} cita «${pieza}», que no existe ni antes ni después`);
        }
      }
    });
    if (antes !== undefined && despues !== undefined && citadas.size > 0) {
      const cambiadas = new Set<IdPieza>();
      for (const id of new Set<IdPieza>([...antes.keys(), ...despues.keys()])) {
        if (haCambiado(antes.get(id) ?? null, despues.get(id) ?? null)) cambiadas.add(id);
      }
      const cambiadaSinCitar = [...cambiadas].find((id) => !citadas.has(id));
      const citadaSinCambiar = [...citadas].find(
        (id) => (antes.has(id) || despues.has(id)) && !cambiadas.has(id),
      );
      if (cambiadaSinCitar !== undefined && citadaSinCambiar !== undefined) {
        anotar(
          'narracion',
          donde,
          `Con «${descripcion}» cambia «${cambiadaSinCitar}» sin que la cite ningún suceso, ` +
            `mientras se cita «${citadaSinCambiar}», que no ha cambiado`,
        );
      }
    }
    revisarReloj(donde, descripcion, estado, siguiente);
    if (antes !== undefined && despues !== undefined) revisarIdentidad(donde, descripcion, antes, despues);
    return { estado: siguiente, sucesos, descripcion };
  };

  return {
    defectos,
    anotar,
    revisarTexto,
    revisarCita,
    llamar,
    revisarEstado,
    revisarInvariantes,
    revisarPaso,
    posibles,
    conocidas,
    recordar,
    huboInvarianteRoto: () => algunInvarianteRoto,
  };
}

type Revisor<Configuracion, Estado, Accion, Suceso> = ReturnType<
  typeof crearRevisor<Configuracion, Estado, Accion, Suceso>
>;

function revisarFicha<Configuracion, Estado, Accion, Suceso>(
  { ficha, motor }: Mesa<Configuracion, Estado, Accion, Suceso>,
  { anotar, revisarTexto, revisarCita }: Revisor<Configuracion, Estado, Accion, Suceso>,
): void {
  const donde = 'ficha';
  const id: string = ficha.id;
  if (id !== motor.id) anotar('ficha', donde, `La ficha es de «${id}», pero el motor es «${motor.id}»`);
  if (!esIdMesa(id) && !esIdInstrumento(id)) {
    anotar(
      'ficha',
      donde,
      `«${id}» no es el nombre de una mesa («lab02/cache») ni de un instrumento («ins-…»)`,
    );
  }
  revisarTexto('ficha', donde, 'El título de la ficha', ficha.titulo, 'rotulo');
  revisarTexto('ficha', donde, 'El resumen de la ficha', ficha.resumen, 'frase');
  ficha.representa.forEach((texto, posicion) => {
    revisarTexto('ficha', donde, `Lo que representa, en el punto ${posicion + 1},`, texto, 'frase');
  });
  ficha.omite.forEach((texto, posicion) => {
    revisarTexto('ficha', donde, `Lo que omite, en el punto ${posicion + 1},`, texto, 'frase');
  });
  ficha.fuentes.forEach(({ recurso, lugar }, posicion) => {
    if (recurso.trim() === '') anotar('ficha', donde, `La fuente ${posicion + 1} no dice qué obra cita`);
    else revisarCita('ficha', donde, `La fuente ${posicion + 1}`, recurso);
    if (lugar.trim() === '')
      anotar('ficha', donde, `La fuente ${posicion + 1} no dice en qué lugar de la obra`);
  });
  const matices = ficha.matices ?? [];
  matices.forEach((matiz, posicion) => {
    if (!esNombreEstable(matiz.id))
      anotar('ficha', donde, `El matiz «${matiz.id}» no tiene un nombre estable`);
    if (matices.findIndex(({ id }) => id === matiz.id) !== posicion) {
      anotar('ficha', donde, `Hay dos matices que se llaman «${matiz.id}»`);
    }
    revisarTexto('ficha', donde, `La lectura directa del matiz «${matiz.id}»`, matiz.directa, 'nombre');
    revisarTexto('ficha', donde, `La lectura inversa del matiz «${matiz.id}»`, matiz.inversa, 'nombre');
    revisarTexto('ficha', donde, `Lo que significa el matiz «${matiz.id}»`, matiz.queSignifica, 'frase');
  });
  if (motor.invariantes.length === 0) {
    anotar('invariante', donde, 'El motor no declara ningún invariante');
  }
  motor.invariantes.forEach(({ nombre }, posicion) => {
    revisarTexto('invariante', donde, `El nombre del invariante ${posicion + 1}`, nombre, 'nombre');
    if (motor.invariantes.findIndex((otro) => otro.nombre === nombre) !== posicion) {
      anotar('invariante', donde, `Hay dos invariantes que se llaman «${nombre}»`);
    }
  });
}

function revisarEscenarioQuieto<Configuracion, Estado, Accion, Suceso>(
  { escenarios }: Mesa<Configuracion, Estado, Accion, Suceso>,
  escenario: Escenario<Configuracion, Estado, Accion>,
  { anotar, revisarTexto }: Revisor<Configuracion, Estado, Accion, Suceso>,
): void {
  const { id, horizonte, fotogramas, prediccion } = escenario;
  const donde = `escena «${id}»`;
  if (!esNombreEstable(id)) anotar('escenario', donde, `«${id}» no es un nombre estable para una escena`);
  if (escenarios.filter((otro) => otro.id === id).length > 1) {
    anotar('escenario', donde, `Hay dos escenas que se llaman «${id}»`);
  }
  revisarTexto('escenario', donde, `El título de «${id}»`, escenario.titulo, 'rotulo');
  revisarTexto('escenario', donde, `La invitación de «${id}»`, escenario.invitacion, 'frase');
  for (const defecto of defectosDeDatoPlano(escenario.configuracion, 'configuracion')) {
    anotar('dato-plano', donde, defecto);
  }
  if (!Number.isSafeInteger(horizonte) || horizonte < 1) {
    anotar(
      'escenario',
      donde,
      `El horizonte de «${id}» tiene que ser un número entero de pasos mayor que cero`,
    );
  }
  if (fotogramas.length === 0) {
    anotar(
      'escenario',
      donde,
      `«${id}» no tiene fotogramas: sin ellos no se imprime ni se lee sin JavaScript`,
    );
  }
  fotogramas.forEach((fotograma, posicion) => {
    if (!Number.isSafeInteger(fotograma) || fotograma < 0 || fotograma > horizonte) {
      anotar(
        'escenario',
        donde,
        `El fotograma ${fotograma} de «${id}» queda fuera de los pasos 0 a ${horizonte}`,
      );
    }
    const anterior = fotogramas[posicion - 1];
    if (anterior !== undefined && anterior >= fotograma) {
      anotar('escenario', donde, `Los fotogramas de «${id}» no van de menor a mayor ni sin repetirse`);
    }
  });
  const { comparar } = escenario;
  if (comparar !== undefined) {
    const [suya, otra] = comparar.rotulos;
    revisarTexto('escenario', donde, `El rótulo de la primera historia de «${id}»`, suya, 'rotulo');
    revisarTexto('escenario', donde, `El rótulo de la segunda historia de «${id}»`, otra, 'rotulo');
    if (suya === otra) anotar('escenario', donde, `Las dos historias de «${id}» se llaman «${suya}»`);
    for (const defecto of defectosDeDatoPlano(comparar.configuracion, 'comparar.configuracion')) {
      anotar('dato-plano', donde, defecto);
    }
    const [una, laOtra] = [escenario, escenaComparada(escenario)].map((cual) => [
      cual?.configuracion,
      cual?.preparacion ?? [],
    ]);
    if (esPlano(una) && esPlano(laOtra) && claveDe(una) === claveDe(laOtra)) {
      anotar(
        'escenario',
        donde,
        `Las dos historias de «${id}» son la misma: cambia la configuración o la preparación de una de ellas`,
      );
    }
  }
  if (prediccion === undefined) return;
  revisarTexto('prediccion', donde, `La pregunta de «${id}»`, prediccion.pregunta, 'pregunta');
  prediccion.opciones.forEach((opcion, posicion) => {
    revisarTexto('prediccion', donde, `La opción ${posicion + 1} de «${id}»`, opcion, 'rotulo');
    if (prediccion.opciones.indexOf(opcion) !== posicion) {
      anotar('prediccion', donde, `La pregunta de «${id}» repite la opción «${opcion}»`);
    }
  });
}

function vigilarPrediccion<Estado>(prediccion: Prediccion<Estado>): {
  readonly prediccion: Prediccion<Estado>;
  readonly leyoCorrecta: () => boolean;
  readonly leyoExplicacion: () => boolean;
  readonly llamoCorrecta: () => boolean;
  readonly llamoExplicacion: () => boolean;
} {
  let llamoCorrecta = false;
  let llamoExplicacion = false;
  let leyoCorrecta = false;
  let leyoExplicacion = false;
  const envolver = <Recibidos extends Finales<Estado>>(base: {
    readonly correcta: (finales: Recibidos) => number;
    readonly explicacion: (finales: Recibidos) => string;
  }) => ({
    correcta: (finales: Recibidos): number => {
      llamoCorrecta = true;
      const vigilado = vigilarLectura(finales);
      const resultado = base.correcta(vigilado.valor);
      leyoCorrecta = vigilado.leido();
      return resultado;
    },
    explicacion: (finales: Recibidos): string => {
      llamoExplicacion = true;
      const vigilado = vigilarLectura(finales);
      const resultado = base.explicacion(vigilado.valor);
      leyoExplicacion = vigilado.leido();
      return resultado;
    },
  });
  let vigilada: Prediccion<Estado>;
  switch (prediccion.segun) {
    case 'esta-historia':
      vigilada = { ...prediccion, ...envolver(prediccion) };
      break;
    case 'todas-las-historias':
      vigilada = { ...prediccion, ...envolver(prediccion) };
      break;
    case 'las-dos-historias':
      vigilada = { ...prediccion, ...envolver(prediccion) };
      break;
  }
  return {
    prediccion: vigilada,
    llamoCorrecta: () => llamoCorrecta,
    llamoExplicacion: () => llamoExplicacion,
    leyoCorrecta: () => leyoCorrecta,
    leyoExplicacion: () => leyoExplicacion,
  };
}

/** La respuesta de la predicción, calculada como la calcula el sitio. */
function revisarPrediccion<Configuracion, Estado, Accion, Suceso>(
  { motor }: Mesa<Configuracion, Estado, Accion, Suceso>,
  escenario: Escenario<Configuracion, Estado, Accion>,
  { anotar, revisarTexto }: Revisor<Configuracion, Estado, Accion, Suceso>,
): void {
  const { id, prediccion } = escenario;
  if (prediccion === undefined) return;
  const donde = `escena «${id}»`;
  const vigilancia = vigilarPrediccion(prediccion);
  const intento = intentar(() => responderEscena(motor, { ...escenario, prediccion: vigilancia.prediccion }));
  if (!intento.ok) {
    anotar(
      'totalidad',
      donde,
      `Al contestar la pregunta de «${id}», salta un error: ${mensajeDe(intento.error)}`,
    );
    return;
  }
  const respuesta = intento.valor;
  if (respuesta === null) return;
  if (vigilancia.llamoCorrecta() && !vigilancia.leyoCorrecta()) {
    anotar('prediccion', donde, `La respuesta de «${id}» no mira los finales: está escrita a mano`);
  }
  if (respuesta.clase === 'sin-respuesta') anotar('prediccion', donde, respuesta.motivo);
  else {
    if (vigilancia.llamoExplicacion() && !vigilancia.leyoExplicacion()) {
      anotar('prediccion', donde, `La explicación de «${id}» no mira los finales: está escrita a mano`);
    }
    const sujeto = `La explicación de la respuesta de «${id}»`;
    revisarTexto('prediccion', donde, sujeto, respuesta.explicacion, 'frase');
  }
}

/** Las acciones con que se preparan todas las escenas: así se prueban también fuera de su momento. */
function recordarPreparaciones<Configuracion, Estado, Accion, Suceso>(
  { escenarios }: Mesa<Configuracion, Estado, Accion, Suceso>,
  revisor: Revisor<Configuracion, Estado, Accion, Suceso>,
): void {
  for (const { preparacion = [], comparar } of escenarios) {
    for (const accion of [...preparacion, ...(comparar?.preparacion ?? [])]) revisor.recordar(accion);
  }
}

/** La última escena de una mesa de laboratorio es `libre`; un instrumento no la necesita. */
function revisarOrdenDeEscenas<Configuracion, Estado, Accion, Suceso>(
  { ficha, escenarios }: Mesa<Configuracion, Estado, Accion, Suceso>,
  { anotar }: Revisor<Configuracion, Estado, Accion, Suceso>,
): void {
  if (esIdMesa(ficha.id) && escenarios.at(-1)?.id !== 'libre') {
    anotar(
      'escenario',
      'escenas',
      'La última escena de una mesa de laboratorio se llama «libre» y deja cambiarlo todo',
    );
  }
}

/** Estado tras la preparación, revisando cada paso; `undefined` si no se llega. */
function prepararEscena<Configuracion, Estado, Accion, Suceso>(
  { motor }: Mesa<Configuracion, Estado, Accion, Suceso>,
  { escenario, lugar }: HistoriaRevisable<Configuracion, Estado, Accion>,
  revisor: Revisor<Configuracion, Estado, Accion, Suceso>,
  noExigidos: Set<string>,
  rotos: Set<string>,
): { readonly estado: Estado; readonly anatomia: Anatomia | undefined } | undefined {
  const dondeInicio = `${lugar}, al iniciar`;
  const configuracion = congelar(copiar(escenario.configuracion));
  const inicial = revisor.llamar(dondeInicio, 'iniciar', () => motor.iniciar(configuracion));
  if (inicial === undefined) return undefined;
  let estado: Estado = congelar(inicial);
  if (esPlano(escenario.configuracion) && esPlano(estado)) {
    const copiaConfig = copiar(escenario.configuracion);
    const otra = intentar(() => motor.iniciar(copiaConfig));
    if (claveDe(copiaConfig) !== claveDe(escenario.configuracion)) {
      revisor.anotar('inmutabilidad', dondeInicio, 'iniciar ha cambiado la configuración que recibió');
    } else if (!otra.ok || !esPlano(otra.valor) || claveDe(otra.valor) !== claveDe(estado)) {
      revisor.anotar(
        'determinismo',
        dondeInicio,
        'iniciar da dos respuestas distintas para la misma configuración',
      );
    }
  }
  let anatomia = revisor.revisarEstado(dondeInicio, estado, noExigidos, rotos);
  const preparacion = escenario.preparacion ?? [];
  for (const [posicion, accion] of preparacion.entries()) {
    const donde = `${lugar}, preparación ${posicion + 1}`;
    let despues: Anatomia | undefined;
    const paso = revisor.revisarPaso(donde, estado, accion, anatomia, (nuevo) => {
      despues = revisor.revisarEstado(donde, nuevo, noExigidos, rotos);
      return despues;
    });
    if (paso === undefined) return undefined;
    if (esPlano(estado) && esPlano(paso.estado) && claveDe(paso.estado) === claveDe(estado)) {
      revisor.anotar(
        'escenario',
        donde,
        `El paso ${posicion + 1} de la preparación («${paso.descripcion}») no cambia el estado`,
      );
    }
    [estado, anatomia] = [paso.estado, despues];
  }
  return { estado, anatomia };
}

const pilotoAtascado = (descripcion: string): string =>
  `siguiente propone «${descripcion}», que no cambia nada: el piloto la repetiría hasta el horizonte`;

/** Sigue el piloto automático hasta el final o el horizonte, comprueba los fotogramas y devuelve su traza. */
function seguirAlPiloto<Configuracion, Estado, Accion, Suceso>(
  { escenario, lugar, conFotogramas }: HistoriaRevisable<Configuracion, Estado, Accion>,
  revisor: Revisor<Configuracion, Estado, Accion, Suceso>,
  partida: { readonly estado: Estado; readonly anatomia: Anatomia | undefined },
  noExigidos: Set<string>,
  rotos: Set<string>,
  guardarMuestra?: (estado: Estado) => void,
): readonly string[] | undefined {
  let { estado, anatomia } = partida;
  let traza: string[] | undefined = esPlano(estado) ? [claveDe(estado)] : undefined;
  let pasos = 0;
  while (pasos < escenario.horizonte) {
    const { siguiente: accion } = revisor.posibles(`${lugar}, paso ${pasos}`, estado);
    if (accion === null) break;
    const donde = `${lugar}, paso ${pasos + 1}`;
    let despues: Anatomia | undefined;
    const paso = revisor.revisarPaso(donde, estado, accion, anatomia, (nuevo) => {
      despues = revisor.revisarEstado(donde, nuevo, noExigidos, rotos);
      return despues;
    });
    if (paso === undefined) {
      traza = undefined;
      break;
    }
    if (esPlano(estado) && esPlano(paso.estado) && claveDe(paso.estado) === claveDe(estado)) {
      revisor.anotar('alternativas', donde, pilotoAtascado(paso.descripcion));
      break;
    }
    guardarMuestra?.(paso.estado);
    if (traza !== undefined) {
      if (esPlano(paso.estado) && esPlano(paso.sucesos)) {
        traza.push(claveDe(paso.sucesos), claveDe(paso.estado));
      } else {
        traza = undefined;
      }
    }
    [estado, anatomia, pasos] = [paso.estado, despues, pasos + 1];
  }
  for (const fotograma of conFotogramas ? escenario.fotogramas : []) {
    if (fotograma > pasos && fotograma <= escenario.horizonte) {
      revisor.anotar(
        'escenario',
        lugar,
        `El fotograma ${fotograma} de «${escenario.id}» no llega: la historia termina en el paso ${pasos}`,
      );
    }
  }
  return traza;
}

/** Lo que podría pasar en un estado, sin revisar nada: para recorrer muchos estados deprisa. */
function posiblesSinRevisar<Configuracion, Estado, Accion, Suceso>(
  { motor }: Mesa<Configuracion, Estado, Accion, Suceso>,
  estado: Estado,
): readonly Accion[] {
  const { alternativas } = motor;
  const intento = intentar(() =>
    alternativas === undefined ? [motor.siguiente(estado)] : alternativas(estado),
  );
  return intento.ok ? intento.valor.filter((accion) => accion !== null) : [];
}

interface NodoDeRecorrido<Estado, Accion> {
  readonly estado: Estado;
  readonly profundidad: number;
  readonly llegada: { readonly desde: NodoDeRecorrido<Estado, Accion>; readonly accion: Accion } | null;
}

function describirPasoDeCamino<Configuracion, Estado, Accion, Suceso>(
  { motor }: Mesa<Configuracion, Estado, Accion, Suceso>,
  accion: Accion,
  estado: Estado,
): string {
  const intento = intentar(() => motor.describir(accion, estado));
  if (intento.ok) return intento.valor;
  return esPlano(accion) ? claveDe(accion) : 'una acción';
}

function caminoDe<Configuracion, Estado, Accion, Suceso>(
  mesa: Mesa<Configuracion, Estado, Accion, Suceso>,
  nodo: NodoDeRecorrido<Estado, Accion>,
  extra?: Accion,
): string[] {
  const pasos: string[] = [];
  for (let actual = nodo.llegada; actual !== null; actual = actual.desde.llegada) {
    pasos.unshift(describirPasoDeCamino(mesa, actual.accion, actual.desde.estado));
  }
  if (extra !== undefined) pasos.push(describirPasoDeCamino(mesa, extra, nodo.estado));
  return pasos;
}

/**
 * Recorre por anchura los estados alcanzables de una historia, sin repetirlos, con sus alternativas y
 * con acciones conocidas de otros momentos. Los primeros `enDetalle` estados se revisan por completo;
 * los demás hasta `limite`, solo con los invariantes. Devuelve `true` si recorrió el espacio entero.
 */
function recorrerEscena<Configuracion, Estado, Accion, Suceso>(
  mesa: Mesa<Configuracion, Estado, Accion, Suceso>,
  { escenario, lugar: sitio }: HistoriaRevisable<Configuracion, Estado, Accion>,
  revisor: Revisor<Configuracion, Estado, Accion, Suceso>,
  partida: Estado,
  { enDetalle, limite }: { readonly enDetalle: number; readonly limite: number },
  noExigidos: Set<string>,
  rotos: Set<string>,
): boolean {
  if (!esPlano(partida)) return true;
  const formato = (profundidad: number, pasos: readonly string[]): string => {
    const base = `${sitio}, a ${profundidad} ${profundidad === 1 ? 'paso' : 'pasos'} del principio`;
    return pasos.length === 0 ? base : `${base} (${pasos.join(' → ')})`;
  };
  const lugarDe =
    (nodo: NodoDeRecorrido<Estado, Accion>): (() => string) =>
    () =>
      formato(nodo.profundidad, caminoDe(mesa, nodo));
  const lugarDelPaso =
    (nodo: NodoDeRecorrido<Estado, Accion>, accion: Accion): (() => string) =>
    () =>
      formato(nodo.profundidad + 1, caminoDe(mesa, nodo, accion));

  const vistos = new Set([claveDe(partida)]);
  const pendientes: NodoDeRecorrido<Estado, Accion>[] = [{ estado: partida, profundidad: 0, llegada: null }];
  let completo = true;
  for (let indice = 0; indice < pendientes.length; indice += 1) {
    const nodo = pendientes[indice];
    if (nodo === undefined) break;
    const { estado, profundidad } = nodo;
    const turno = indice + 1;
    const detallado = turno <= enDetalle;
    const donde = lugarDe(nodo);
    if (detallado) revisor.revisarEstado(donde, estado, noExigidos, rotos);
    else revisor.revisarInvariantes(donde, estado, noExigidos, rotos);
    if (profundidad >= escenario.horizonte) continue;
    if (!detallado && !completo) continue;
    const lectura = detallado ? revisor.posibles(donde, estado) : null;
    const posibles = lectura !== null ? lectura.alternativas : posiblesSinRevisar(mesa, estado);
    const clavePropuesta =
      lectura?.siguiente !== null && lectura?.siguiente !== undefined && esPlano(lectura.siguiente)
        ? claveDe(lectura.siguiente)
        : null;
    const resultadosDeAlternativas = new Map<string, string>();
    const accionesDeAlternativas = new Set<string>();
    const acciones = [...posibles, ...porTurnos(revisor.conocidas, turno)];
    for (const [posicionAccion, accion] of acciones.entries()) {
      const esAlternativa = posicionAccion < posibles.length;
      const paso = detallado
        ? revisor.revisarPaso(lugarDelPaso(nodo, accion), estado, accion, undefined, () => undefined)
        : undefined;
      const siguiente = detallado ? paso?.estado : sinRevisar(mesa, estado, accion);
      if (siguiente === undefined || !esPlano(siguiente)) continue;
      const clave = claveDe(siguiente);
      if (detallado && paso !== undefined) {
        if (
          clavePropuesta !== null &&
          esPlano(accion) &&
          claveDe(accion) === clavePropuesta &&
          clave === claveDe(estado)
        ) {
          revisor.anotar('alternativas', lugarDelPaso(nodo, accion), pilotoAtascado(paso.descripcion));
        }
        if (
          esAlternativa &&
          mesa.motor.alternativas !== undefined &&
          esPlano(accion) &&
          esPlano(paso.sucesos)
        ) {
          const claveAccion = claveDe(accion);
          if (!accionesDeAlternativas.has(claveAccion)) {
            accionesDeAlternativas.add(claveAccion);
            const claveResultado = claveDe([siguiente, paso.sucesos]);
            const otra = resultadosDeAlternativas.get(claveResultado);
            if (otra !== undefined) {
              revisor.anotar(
                'alternativas',
                donde,
                `Las alternativas «${otra}» y «${paso.descripcion}» llevan al mismo estado y producen los mismos sucesos`,
              );
            } else {
              resultadosDeAlternativas.set(claveResultado, paso.descripcion);
            }
          }
        }
      }
      if (vistos.has(clave)) continue;
      if (vistos.size >= limite) {
        completo = false;
        continue;
      }
      vistos.add(clave);
      pendientes.push({
        estado: congelar(siguiente),
        profundidad: profundidad + 1,
        llegada: { desde: nodo, accion },
      });
    }
  }
  return completo;
}

/** Unas pocas acciones de la lista, distintas en cada turno, para probarlas todas sin probarlas siempre. */
function porTurnos<Accion>(acciones: readonly Accion[], turno: number): readonly Accion[] {
  if (acciones.length <= CONOCIDAS_POR_ESTADO) return acciones;
  return Array.from(
    { length: CONOCIDAS_POR_ESTADO },
    (_, desplazamiento) => acciones[(turno * CONOCIDAS_POR_ESTADO + desplazamiento) % acciones.length],
  ).filter((accion) => accion !== undefined);
}

function sinRevisar<Configuracion, Estado, Accion, Suceso>(
  { motor }: Mesa<Configuracion, Estado, Accion, Suceso>,
  estado: Estado,
  accion: Accion,
): Estado | undefined {
  const intento = intentar(() => motor.reducir(estado, accion));
  return intento.ok ? intento.valor.estado : undefined;
}

const MUESTRA_DE_ESTADOS = 12;
const HOJAS_POR_ESTADO = 40;
const PERTURBACIONES_MAXIMAS = 120;

type PasoDeRuta = string | number;

function recorrerRuta(raiz: unknown, ruta: readonly PasoDeRuta[]): object | undefined {
  let actual: unknown = raiz;
  for (const paso of ruta) {
    if (typeof actual !== 'object' || actual === null) return undefined;
    actual = Reflect.get(actual, paso);
  }
  return typeof actual === 'object' && actual !== null ? actual : undefined;
}

/** Genera copias de `estado` alterando un solo campo o lista, para comprobar que algún invariante lo nota. */
function estropearEstado<Estado>(estado: Estado, presupuesto: number): Estado[] {
  if (typeof estado !== 'object' || estado === null || !esPlano(estado)) return [];
  const hojas: { readonly ruta: readonly PasoDeRuta[]; readonly valor: number | boolean | string }[] = [];
  const listas: { readonly ruta: readonly PasoDeRuta[]; readonly longitud: number }[] = [];
  const textos = new Set<string>();
  const explorar = (valor: unknown, ruta: readonly PasoDeRuta[]): void => {
    if (hojas.length >= HOJAS_POR_ESTADO) return;
    if (typeof valor === 'number' || typeof valor === 'boolean' || typeof valor === 'string') {
      if (typeof valor === 'string' && textos.size < 8) textos.add(valor);
      if (ruta.length > 0) hojas.push({ ruta, valor });
      return;
    }
    if (typeof valor !== 'object' || valor === null) return;
    if (Array.isArray(valor)) {
      if (valor.length > 0 && ruta.length > 0) listas.push({ ruta, longitud: valor.length });
      for (let i = 0; i < valor.length && hojas.length < HOJAS_POR_ESTADO; i += 1) {
        explorar(Reflect.get(valor, i), [...ruta, i]);
      }
      return;
    }
    for (const clave of Object.keys(valor)) {
      if (hojas.length >= HOJAS_POR_ESTADO) break;
      explorar(Reflect.get(valor, clave), [...ruta, clave]);
    }
  };
  explorar(estado, []);

  const resultados: Estado[] = [];
  const candidatos = (valor: number | boolean | string): readonly unknown[] => {
    if (typeof valor === 'number') return [valor + 1, valor - 1, -valor - 1];
    if (typeof valor === 'boolean') return [!valor];
    return [...[...textos].filter((otro) => otro !== valor), ''];
  };
  for (const { ruta, valor } of hojas) {
    const padreRuta = ruta.slice(0, -1);
    const clave = ruta.at(-1);
    if (clave === undefined) continue;
    for (const reemplazo of candidatos(valor)) {
      if (resultados.length >= presupuesto) return resultados;
      const copia = copiar(estado);
      const contenedor = recorrerRuta(copia, padreRuta);
      if (contenedor !== undefined && Reflect.set(contenedor, clave, reemplazo)) resultados.push(copia);
    }
  }
  for (const { ruta, longitud } of listas) {
    if (resultados.length >= presupuesto) break;
    const duplicada = copiar(estado);
    const destino = recorrerRuta(duplicada, ruta);
    if (destino !== undefined) {
      Reflect.set(destino, longitud, copiar(Reflect.get(destino, 0)));
      resultados.push(duplicada);
    }
  }
  return resultados;
}

/** Comprueba que ningún invariante ignore el estado y que alguno note un estado estropeado. */
function revisarInvariantesVacios<Configuracion, Estado, Accion, Suceso>(
  { motor }: Mesa<Configuracion, Estado, Accion, Suceso>,
  muestra: readonly Estado[],
  revisor: Revisor<Configuracion, Estado, Accion, Suceso>,
): void {
  const primero = muestra[0];
  if (motor.invariantes.length === 0 || primero === undefined) return;
  if (typeof primero === 'object' && primero !== null) {
    for (const { nombre, seCumple } of motor.invariantes) {
      const vigilado = vigilarLectura(primero);
      const intento = intentar(() => seCumple(vigilado.valor));
      if (intento.ok && intento.valor && !vigilado.leido()) {
        revisor.anotar(
          'invariante',
          'invariantes',
          `El invariante «${nombre}» no mira el estado: siempre dice que se cumple`,
        );
      }
    }
  }
  if (revisor.huboInvarianteRoto()) return;
  let probadas = 0;
  for (const estado of muestra) {
    if (probadas >= PERTURBACIONES_MAXIMAS) break;
    for (const estropeado of estropearEstado(estado, PERTURBACIONES_MAXIMAS - probadas)) {
      probadas += 1;
      for (const { seCumple } of motor.invariantes) {
        const intento = intentar(() => seCumple(estropeado));
        if (intento.ok && !intento.valor) return;
      }
    }
  }
  if (probadas > 0) {
    revisor.anotar(
      'invariante',
      'invariantes',
      'Ningún invariante nota un estado estropeado: revisa que comprueben algo real',
    );
  }
}

/**
 * Todo lo que se puede comprobar de una mesa sin azar: su ficha y sus escenas, cada una siguiendo al
 * piloto automático y recorriendo sus estados por anchura, los primeros con todo detalle y el resto
 * hasta `limite` (por omisión `MAXIMO_DE_ESTADOS`) comprobando los invariantes.
 */
export function revisarMesa<Configuracion, Estado, Accion, Suceso>(
  mesa: Mesa<Configuracion, Estado, Accion, Suceso>,
  { estados = ESTADOS_EN_DETALLE, limite, espacioCompleto = false, recursos }: OpcionesDeRevision = {},
): Defecto[] {
  const limiteReal = limite ?? Math.max(estados, MAXIMO_DE_ESTADOS);
  const revisor = crearRevisor(mesa, recursos);
  revisarFicha(mesa, revisor);
  revisarOrdenDeEscenas(mesa, revisor);
  for (const escenario of mesa.escenarios) revisarEscenarioQuieto(mesa, escenario, revisor);
  recordarPreparaciones(mesa, revisor);
  const muestra: Estado[] = [];
  const clavesDeMuestra = new Set<string>();
  const guardarMuestra = (estado: Estado): void => {
    if (muestra.length >= MUESTRA_DE_ESTADOS || !esPlano(estado)) return;
    const clave = claveDe(estado);
    if (clavesDeMuestra.has(clave)) return;
    clavesDeMuestra.add(clave);
    muestra.push(estado);
  };
  for (const escenario of mesa.escenarios) {
    const noExigidos = new Set<string>();
    const rotos = new Set<string>();
    const trazas: (readonly string[] | undefined)[] = [];
    for (const historia of historiasDe(escenario)) {
      const partida = prepararEscena(mesa, historia, revisor, noExigidos, rotos);
      if (partida === undefined) continue;
      guardarMuestra(partida.estado);
      trazas.push(seguirAlPiloto(historia, revisor, partida, noExigidos, rotos, guardarMuestra));
      const completo = recorrerEscena(
        mesa,
        historia,
        revisor,
        partida.estado,
        { enDetalle: estados, limite: limiteReal },
        noExigidos,
        rotos,
      );
      if (espacioCompleto && !completo) {
        revisor.anotar(
          'invariante',
          historia.lugar,
          `Tiene más de ${limiteReal} estados alcanzables: no se han podido comprobar los invariantes en todos`,
        );
      }
    }
    if (escenario.comparar !== undefined) {
      const [primeraTraza, segundaTraza] = trazas;
      if (
        primeraTraza !== undefined &&
        segundaTraza !== undefined &&
        claveDe(primeraTraza) === claveDe(segundaTraza)
      ) {
        revisor.anotar(
          'escenario',
          `escena «${escenario.id}»`,
          `Las dos historias de «${escenario.id}» son iguales paso a paso: la configuración de comparar no cambia nada`,
        );
      }
    }
    for (const nombre of noExigidos) {
      if (rotos.has(nombre)) continue;
      revisor.anotar(
        'invariante',
        `escena «${escenario.id}»`,
        `«${nombre}» deja de exigirse en la escena «${escenario.id}», pero no se rompe en ninguno de sus estados: ` +
          'la escena promete enseñar algo que no ocurre',
      );
    }
    revisarPrediccion(mesa, escenario, revisor);
  }
  revisarInvariantesVacios(mesa, muestra, revisor);
  return revisor.defectos;
}

/**
 * Sigue una historia decidida de antemano desde el principio de una escena, revisando cada paso, y se
 * detiene en el horizonte o en el primer paso que tenga algún defecto. Es lo que repiten las pruebas al
 * azar: `escena` y los índices de las decisiones se toman en módulo.
 */
export function revisarRecorrido<Configuracion, Estado, Accion, Suceso>(
  mesa: Mesa<Configuracion, Estado, Accion, Suceso>,
  escena: number,
  decisiones: readonly Decision<Accion>[],
): Defecto[] {
  const [primera, ...resto] = mesa.escenarios;
  const historias: HistoriasRevisables<Configuracion, Estado, Accion> = [
    ...historiasDe(primera),
    ...resto.flatMap((escenario) => historiasDe(escenario)),
  ];
  const historia = historias[escena % historias.length] ?? historias[0];
  const { escenario, lugar } = historia;
  const revisor = crearRevisor(mesa);
  recordarPreparaciones(mesa, revisor);
  const [noExigidos, rotos] = [new Set<string>(), new Set<string>()];
  const partida = prepararEscena(mesa, historia, revisor, noExigidos, rotos);
  if (partida === undefined || revisor.defectos.length > 0) return revisor.defectos;
  let { estado, anatomia } = partida;
  let pasos = 0;
  for (const decision of decisiones) {
    if (pasos >= escenario.horizonte) break;
    const { siguiente, alternativas } = revisor.posibles(`${lugar}, paso ${pasos}`, estado);
    const accion = elegir(decision, siguiente, alternativas, revisor.conocidas);
    if (revisor.defectos.length > 0) break;
    if (accion === undefined) continue;
    const donde = `${lugar}, paso ${pasos + 1}`;
    let despues: Anatomia | undefined;
    const paso = revisor.revisarPaso(donde, estado, accion, anatomia, (otro) => {
      despues = revisor.revisarEstado(donde, otro, noExigidos, rotos);
      return despues;
    });
    if (paso === undefined) break;
    if (
      decision.tipo === 'piloto' &&
      esPlano(estado) &&
      esPlano(paso.estado) &&
      claveDe(paso.estado) === claveDe(estado)
    ) {
      revisor.anotar('alternativas', donde, pilotoAtascado(paso.descripcion));
    }
    if (revisor.defectos.length > 0) break;
    [estado, anatomia, pasos] = [paso.estado, despues, pasos + 1];
  }
  return revisor.defectos;
}

function elegir<Accion>(
  decision: Decision<Accion>,
  siguiente: Accion | null,
  alternativas: readonly Accion[],
  conocidas: readonly Accion[],
): Accion | undefined {
  switch (decision.tipo) {
    case 'piloto':
      return siguiente ?? undefined;
    case 'alternativa':
      return alternativas[decision.indice % Math.max(alternativas.length, 1)];
    case 'conocida':
      return conocidas[decision.indice % Math.max(conocidas.length, 1)];
    case 'propia':
      return decision.accion;
  }
}
