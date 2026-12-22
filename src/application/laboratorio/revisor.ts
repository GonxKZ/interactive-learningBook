/**
 * Quien revisa una mesa: llama a cada función del motor, comprueba lo que devuelve y guarda los defectos.
 *
 * Un mismo defecto se cuenta una vez, en el primer sitio en que aparece, y de cada regla se cuentan tres
 * como mucho. No sabe nada de escenas ni de historias: eso es de `recorrido.ts`.
 */
import type { IdPieza, IdRecurso } from '#dominio/compartido/identificadores.ts';
import { mismoDato } from '#dominio/laboratorios/nucleo/datos.ts';
import { haCambiado } from '#dominio/laboratorios/nucleo/motor.ts';
import type { Mesa, PiezaViva } from '#dominio/laboratorios/nucleo/motor.ts';
import { claveDe, congelar, copiar, defectosDeDatoPlano, esDatoPlano } from './datos.ts';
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

/** Acciones distintas, de las ya vistas, que se guardan para probarlas fuera de su momento. */
const ACCIONES_CONOCIDAS = 24;
/** Defectos de una misma regla que se cuentan: los demás suelen ser el mismo con otras palabras. */
const DEFECTOS_POR_REGLA = 3;
/** Mismo patrón que las piezas de las láminas (`src/domain/anatomia/defectos.ts`). */
const PATRON_DE_PIEZA = /^[a-z0-9]+(?:-[a-z0-9]+)*(?:\/[a-z0-9]+(?:-[a-z0-9]+)*)*$/u;

export type Anatomia = ReadonlyMap<IdPieza, PiezaViva>;
/** Un sitio, o cómo escribirlo si de verdad aparece un defecto en él. */
export type Donde = string | (() => string);

const escribir = (texto: Donde): string => (typeof texto === 'function' ? texto() : texto);

export type Intento<Valor> =
  { readonly ok: true; readonly valor: Valor } | { readonly ok: false; readonly error: unknown };

export function intentar<Valor>(hacer: () => Valor): Intento<Valor> {
  try {
    return { ok: true, valor: hacer() };
  } catch (error) {
    return { ok: false, error };
  }
}

export const mensajeDe = (error: unknown): string => (error instanceof Error ? error.message : String(error));
const esEscrituraProhibida = (error: unknown): boolean =>
  error instanceof TypeError && /read.only|not extensible|Cannot delete|Cannot assign/iu.test(error.message);

const sinSucesos = (descripcion: string): string =>
  `«${descripcion}» no produce ningún suceso: hasta una acción que no procede tiene que contar por qué`;

/** Si volver a preguntar da lo mismo. Lo que no es un dato plano ya tiene su propio defecto. */
function mismaRespuesta(primera: unknown, otraVez: () => unknown): boolean {
  const segunda = intentar(otraVez);
  if (!segunda.ok) return false;
  const { valor } = segunda;
  // Casi siempre son iguales, así que se mira eso antes. Un ciclo lo haría interminable, y falla.
  const iguales = intentar(() => mismoDato(primera, valor));
  return (iguales.ok && iguales.valor) || !esDatoPlano(primera) || !esDatoPlano(valor);
}

/** Qué invariantes deja de exigir una escena y cuáles de ellos se han roto en algún estado. */
export interface Exigencias {
  readonly noExigidos: Set<string>;
  readonly rotos: Set<string>;
}

/** Lo que hace falta para revisar una mesa: sus defectos, sin repetir, y la memoria de lo ya visto. */
export function crearRevisor<Configuracion, Estado, Accion, Suceso>(
  mesa: Mesa<Configuracion, Estado, Accion, Suceso>,
  recursos?: ReadonlySet<IdRecurso>,
) {
  const { motor, ficha } = mesa;
  const defectos: Defecto[] = [];
  const anotados = new Set<string>();
  const porRegla = new Map<Regla, number>();
  const claves = new WeakMap<object, string>();
  const faltas = new Map<FormaDeTexto, Map<string, readonly string[]>>();
  /** Claves de los estados cuyas piezas ya se han mirado: el piloto y el recorrido pasan por los mismos. */
  const examinados = new Set<string>();
  const conocidas: Accion[] = [];
  const clavesConocidas = new Set<string>();
  let algunInvarianteRoto = false;

  const anotar = (regla: Regla, donde: Donde, mensaje: string): void => {
    const clave = `${regla}\u0000${mensaje}`;
    if (anotados.has(clave)) return;
    anotados.add(clave);
    const cuantos = porRegla.get(regla) ?? 0;
    porRegla.set(regla, cuantos + 1);
    if (cuantos < DEFECTOS_POR_REGLA) defectos.push({ regla, donde: escribir(donde), mensaje });
  };

  /** Clave de un objeto congelado, que no puede cambiar: se calcula una vez. */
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
    sujeto: Donde,
    texto: string,
    forma: FormaDeTexto,
  ): void => {
    let deEsaForma = faltas.get(forma);
    if (deEsaForma === undefined) faltas.set(forma, (deEsaForma = new Map<string, readonly string[]>()));
    let suyas = deEsaForma.get(texto);
    if (suyas === undefined) deEsaForma.set(texto, (suyas = faltasDeTexto(texto, forma)));
    for (const falta of suyas) anotar(regla, donde, `${escribir(sujeto)} ${falta}`);
  };

  const revisarCita = (regla: Regla, donde: Donde, sujeto: string, recurso: IdRecurso): void => {
    if (recursos !== undefined && recurso.trim() !== '' && !recursos.has(recurso)) {
      anotar(regla, donde, `${sujeto} cita «${recurso}», que no existe en el catálogo`);
    }
  };

  /** Ejecuta una función del motor; si lanza, lo anota y devuelve `undefined`. */
  const llamar = <Valor>(donde: Donde, que: Donde, hacer: () => Valor): Valor | undefined => {
    const intento = intentar(hacer);
    if (intento.ok) return intento.valor;
    if (esEscrituraProhibida(intento.error)) {
      anotar('inmutabilidad', donde, `${escribir(que)} modifica lo que recibe: ${mensajeDe(intento.error)}`);
    } else {
      anotar('totalidad', donde, `${escribir(que)} lanza un error: ${mensajeDe(intento.error)}`);
    }
    return undefined;
  };

  /** Que `dato` sea un dato plano, o todo lo que se lo impide. */
  const revisarDato = (donde: Donde, dato: unknown, raiz: string): boolean => {
    if (esDatoPlano(dato)) return true;
    for (const defecto of defectosDeDatoPlano(dato, raiz)) anotar('dato-plano', donde, defecto);
    return false;
  };

  const describir = (donde: Donde, accion: Accion, estado: Estado): string => {
    const descripcion = llamar(donde, 'describir', () => motor.describir(accion, estado));
    if (descripcion === undefined) return esDatoPlano(accion) ? claveDe(accion) : 'una acción';
    if (!mismaRespuesta(descripcion, () => motor.describir(accion, estado))) {
      anotar('determinismo', donde, 'describir da dos respuestas distintas para el mismo estado');
    }
    revisarTexto('descripcion', donde, `La descripción «${descripcion}»`, descripcion, 'rotulo');
    return descripcion;
  };

  const recordar = (accion: Accion): void => {
    if (conocidas.length >= ACCIONES_CONOCIDAS || !esDatoPlano(accion)) return;
    const clave = claveDe(accion);
    if (clavesConocidas.has(clave)) return;
    clavesConocidas.add(clave);
    conocidas.push(congelar(copiar(accion)));
  };

  /** Los invariantes, en un solo estado. Apunta en `exigencias` los que no se exigen y los que se rompen. */
  const revisarInvariantes = (
    donde: Donde,
    estado: Estado,
    { noExigidos, rotos }: Exigencias,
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
    revisarTexto('anatomia', donde, () => `El nombre de «${id}»`, pieza.nombre, 'rotulo');
    revisarTexto('anatomia', donde, () => `El valor de «${id}»`, pieza.valor, 'valor');
    revisarTexto('anatomia', donde, () => `La explicación de «${id}»`, pieza.explicacion, 'frase');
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
    // La lista crece mientras se recorre: cada pieza añade detrás sus partes.
    for (const [id, padre] of pendientes) {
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
  const revisarEstado = (donde: Donde, estado: Estado, exigencias: Exigencias): Anatomia | undefined => {
    if (revisarDato(donde, estado, 'estado')) examinados.add(claveFija(estado));
    revisarInvariantes(donde, estado, exigencias, true);
    return revisarAnatomia(donde, estado);
  };

  /** Lo mismo, sin volver a mirar las piezas de un estado que ya se ha visto por otro camino. */
  const revisarEstadoNuevo = (donde: Donde, estado: Estado, exigencias: Exigencias): void => {
    if (esDatoPlano(estado) && examinados.has(claveFija(estado))) {
      revisarInvariantes(donde, estado, exigencias);
    } else revisarEstado(donde, estado, exigencias);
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
    const planas = todas.filter((accion) => esDatoPlano(accion));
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
    } else if (siguiente !== null && esDatoPlano(siguiente) && !claves.includes(claveDe(siguiente))) {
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
    revisarDato(donde, accion, 'accion');
    recordar(accion);
    const descripcion = describir(donde, accion, estado);
    const recibida = congelar(accion);
    const transicion = llamar(donde, `reducir, con «${descripcion}»,`, () => motor.reducir(estado, recibida));
    if (transicion === undefined) return undefined;
    const { estado: siguiente, sucesos } = transicion;
    congelar(transicion);
    revisarDato(donde, sucesos, 'sucesos');
    if (esDatoPlano(estado) && esDatoPlano(accion) && esDatoPlano(siguiente) && esDatoPlano(sucesos)) {
      const [copiaDelEstado, copiaDeLaAccion] = [copiar(estado), copiar(accion)];
      const otra = intentar(() => motor.reducir(copiaDelEstado, copiaDeLaAccion));
      if (!mismoDato(copiaDelEstado, estado) || !mismoDato(copiaDeLaAccion, accion)) {
        anotar('inmutabilidad', donde, `Con «${descripcion}», reducir ha cambiado el estado que recibió`);
      } else if (
        !otra.ok ||
        !mismoDato(otra.valor.estado, siguiente) ||
        !mismoDato(otra.valor.sucesos, sucesos)
      ) {
        anotar(
          'determinismo',
          donde,
          `Con «${descripcion}», reducir da dos resultados distintos para el mismo estado`,
        );
      }
    }
    if (sucesos.length === 0) {
      anotar('sucesos', donde, sinSucesos(descripcion));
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

  /** Lo que podría pasar ahora, sin mirar nada más que si se puede preguntar: para muchos estados seguidos. */
  const posiblesDeprisa = (donde: Donde, estado: Estado): readonly Accion[] => {
    const { alternativas } = motor;
    const lista = llamar(donde, alternativas === undefined ? 'siguiente' : 'alternativas', () =>
      alternativas === undefined ? [motor.siguiente(estado)] : alternativas(estado),
    );
    return (lista ?? []).filter((accion) => accion !== null).filter((accion) => esDatoPlano(accion));
  };

  /** El estado al que lleva una acción, comprobando solo que el paso se puede dar y que cuenta algo. */
  const darPasoDeprisa = (donde: Donde, estado: Estado, accion: Accion): Estado | undefined => {
    const nombre = (): string => {
      const descripcion = intentar(() => motor.describir(accion, estado));
      return descripcion.ok ? descripcion.valor : claveDe(accion);
    };
    const transicion = llamar(
      donde,
      () => `reducir, con «${nombre()}»,`,
      () => motor.reducir(estado, congelar(accion)),
    );
    if (transicion === undefined) return undefined;
    if (transicion.sucesos.length === 0) anotar('sucesos', donde, sinSucesos(nombre()));
    const siguiente = congelar(transicion.estado);
    return revisarDato(donde, siguiente, 'estado') ? siguiente : undefined;
  };

  return {
    defectos,
    anotar,
    claveFija,
    revisarTexto,
    revisarCita,
    revisarDato,
    llamar,
    revisarEstado,
    revisarEstadoNuevo,
    revisarInvariantes,
    revisarPaso,
    posibles,
    posiblesDeprisa,
    darPasoDeprisa,
    conocidas,
    recordar,
    huboInvarianteRoto: () => algunInvarianteRoto,
  };
}

export type Revisor<Configuracion, Estado, Accion, Suceso> = ReturnType<
  typeof crearRevisor<Configuracion, Estado, Accion, Suceso>
>;
