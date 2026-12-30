/**
 * Lo que se exige a la `Vista` de una mesa, sin abrir un navegador: se dibuja en los estados de sus escenas y
 * se compara lo dibujado con lo que declara el motor. Pasa por todas las vistas registradas desde
 * `pruebas/laboratorio/cada-dibujo.ts`, sin que su autor tenga que pedir nada.
 *
 * Que nada se pise, se corte o quede tapado solo se sabe midiendo, y eso se mira en Chrome.
 */
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { congelar, copiar } from '#aplicacion/laboratorio/datos.ts';
import { crearExaminador } from '#aplicacion/laboratorio/examen.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Examinador } from '#aplicacion/laboratorio/examen.ts';
import { intentar, mensajeDe } from '#aplicacion/laboratorio/revisor.ts';
import type { Escenario, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { repartir, SIN_ATENCION } from '../atributos.ts';
import type { AtributosDePieza, Dibujo, PropiedadesDeVista, VistaRegistrada } from '../vista.ts';
import { crearLibreta } from './defectos.ts';
import type { Anotar, DefectoDeVista } from './defectos.ts';
import { leerDibujo } from './dibujado.ts';
import { momentosDe } from './momentos.ts';
import type { Momento } from './momentos.ts';
import { escenasConAjustes, esDeOtraEscena, probarAjuste } from './revisar-ajustes.ts';
import { revisarDibujo, revisarIdentificadores } from './revisar-dibujo.ts';

export interface OpcionesDeRevisionDeVista {
  /** Estados que se dibujan en cada historia, contando los de la historia que se cuenta sola. Por omisión, 60. */
  readonly estados?: number;
}

const ESTADOS = 60;
/** Estados que se dibujan de la historia que empieza con cada valor de un ajuste. */
const ESTADOS_POR_AJUSTE = 4;

type Medio = 'pantalla' | 'papel';
const MEDIOS: readonly Medio[] = ['pantalla', 'papel'];

/** `pieza` y `relacion` sin nada que cuente cómo está la pieza: lo que quede distinto lo ha dibujado la vista. */
const SIN_CONTAR_NADA: Pick<PropiedadesDeVista<unknown, unknown, unknown, unknown>, 'pieza' | 'relacion'> = {
  pieza: (id) => ({
    'data-pieza': id,
    'data-elegida': undefined,
    'data-senalada': undefined,
    'data-cambiada': undefined,
    'data-vecina': undefined,
    role: undefined,
    tabIndex: undefined,
    'aria-label': undefined,
  }),
  relacion: (desde, hacia) => ({
    'data-relacion': `${desde} ${hacia}`,
    'data-desde': desde,
    'data-hacia': hacia,
    'data-encendida': undefined,
  }),
};

/** `pieza` con todo encendido: lo que falte en el elemento no llegaría nunca, y al tocar la pieza no se vería nada. */
const ENCENDIDA = {
  'data-elegida': '',
  'data-senalada': '',
  'data-cambiada': '',
  'data-vecina': '',
} as const satisfies Partial<AtributosDePieza>;

const sinHacerNada = (): void => undefined;

/** Con lo que empiezan los `id` de `useId` en cada uno de los dos dibujos que se comparan. */
const UNA = 'una-de-las-dos-';
const OTRA = 'otra-de-las-dos-';

/** La primera pieza que no está igual en dos estados, con lo que vale en cada uno; `null` si no hay ninguna. */
function diferencia<Estado>(
  examinador: Examinador<Estado>,
  uno: Estado,
  otro: Estado,
  cuenta: (id: IdPieza) => boolean = () => true,
): string | null {
  const ids = new Set([...examinador.todas(uno), ...examinador.todas(otro)].map(({ id }) => id));
  for (const id of [...ids].filter(cuenta)) {
    if (!examinador.haCambiado(uno, otro, id)) continue;
    const [antes, ahora] = [uno, otro].map((estado) => examinador.examinar(estado, id)?.valor ?? 'no existe');
    return antes === ahora ? `«${id}» no está igual` : `«${id}»: «${antes}» y «${ahora}»`;
  }
  return null;
}

function crearRevisorDeVista<Configuracion, Estado, Accion, Suceso>(
  { motor }: Mesa<Configuracion, Estado, Accion, Suceso>,
  dibujo: Dibujo<Configuracion, Estado, Accion, Suceso>,
  anotar: Anotar,
) {
  type SuMomento = Momento<Configuracion, Estado, Accion, Suceso>;
  type SusPropiedades = PropiedadesDeVista<Configuracion, Estado, Accion, Suceso>;
  const examinador = crearExaminador(motor);
  const guardadaEn = (id: IdPieza, estado: Estado): IdPieza | null => dibujo.guardadaEn?.(id, estado) ?? null;

  const propiedadesDe = ({ escena, instante }: SuMomento, medio: Medio): SusPropiedades => {
    const { configuracion, estado, anterior, sucesos, paso, pasos } = instante;
    const manda = medio === 'pantalla' ? sinHacerNada : null;
    return {
      ...{ configuracion, estado, anterior, sucesos, paso, pasos, escena, medio },
      ...repartir(examinador, instante, SIN_ATENCION, medio),
      ...{ actuar: manda, irA: manda },
    };
  };

  const pintar = (propiedades: SusPropiedades, prefijo = UNA): string =>
    renderToStaticMarkup(createElement(dibujo.Vista, propiedades), { identifierPrefix: prefijo });

  /** Lo pintado, o `null` si la vista falla, que queda anotado. */
  const intentarPintar = (propiedades: SusPropiedades, donde: string): string | null => {
    const intento = intentar(() => pintar(propiedades));
    if (intento.ok) return intento.valor;
    anotar('dibujo', donde, `La vista falla: ${mensajeDe(intento.error)}`);
    return null;
  };

  const enMedio = ({ lugar }: SuMomento, medio: Medio): string => `${lugar}, en ${medio}`;

  /** Mira un dibujo. Devuelve si se ha podido dibujar. */
  const revisarMomento = (momento: SuMomento, medio: Medio): boolean => {
    const donde = enMedio(momento, medio);
    const propiedades = propiedadesDe(momento, medio);
    const pintado = intentarPintar(propiedades, donde);
    if (pintado === null) return false;
    const otraVez = pintar(propiedades, OTRA);
    if (otraVez.replaceAll(OTRA, UNA) !== pintado) {
      anotar('dibujo', donde, 'Con las mismas propiedades no se dibuja dos veces igual');
    }
    const elementos = leerDibujo(pintado);
    const { estado } = momento.instante;
    const { pieza } = propiedades;
    const suCaja = (id: IdPieza) => guardadaEn(id, estado);
    revisarDibujo({ examinador, estado, elementos, medio, pieza, guardadaEn: suCaja }, donde, anotar);
    revisarIdentificadores(elementos, leerDibujo(otraVez), donde, anotar);
    return true;
  };

  const revisarEncendidas = (momento: SuMomento): void => {
    const donde = enMedio(momento, 'pantalla');
    const propiedades = propiedadesDe(momento, 'pantalla');
    const pieza: SusPropiedades['pieza'] = (id) => ({ ...propiedades.pieza(id), ...ENCENDIDA });
    const pintado = intentarPintar({ ...propiedades, pieza }, donde);
    for (const { atributos } of pintado === null ? [] : leerDibujo(pintado)) {
      const id = atributos.get('data-pieza');
      const faltan = Object.keys(ENCENDIDA).filter((uno) => !atributos.has(uno));
      if (id === undefined || faltan.length === 0) continue;
      anotar(
        'piezas',
        donde,
        `El elemento de «${id}» no conserva lo que reparte pieza('${id}'): ${faltan.join(', ')}`,
      );
    }
  };

  /**
   * Busca dos estados distintos que se dibujen igual. Cada uno se dibuja como si fuera el de partida, para que
   * no los distinga el número del paso ni lo que ha ocurrido en él.
   */
  const revisarCambios = (momentos: readonly SuMomento[], medio: Medio): void => {
    const partida = { anterior: null, sucesos: [], paso: 0, pasos: 0 };
    const dibujados = new Map<string, SuMomento>();
    for (const momento of momentos) {
      const donde = enMedio(momento, medio);
      const propiedades = { ...propiedadesDe(momento, medio), ...SIN_CONTAR_NADA, ...partida };
      const pintado = intentarPintar(propiedades, `${donde}, si ese estado es el de partida`);
      if (pintado === null) continue;
      const otro = dibujados.get(pintado);
      if (otro === undefined) {
        dibujados.set(pintado, momento);
        continue;
      }
      const [antes, ahora] = [otro.instante.estado, momento.instante.estado];
      // Lo que está en una caja cerrada en los dos no se ve, y no tiene que notarse.
      const cual = diferencia(
        examinador,
        antes,
        ahora,
        (id) => guardadaEn(id, antes) === null || guardadaEn(id, ahora) === null,
      );
      if (cual !== null) {
        anotar('cambios', donde, `Se dibuja igual que ${otro.lugar}, y no es lo mismo: ${cual}`);
      }
    }
  };

  /**
   * Busca piezas que se quedan como estaban cuando su dato cambia. Que otra parte del dibujo cambie no basta: la
   * que enseña un dato antiguo miente. Aquí sí cuenta el paso anterior, que es de donde sale un dato atrasado.
   */
  const revisarDatos = (momentos: readonly SuMomento[], medio: Medio): void => {
    const vistos = new Map<string, SuMomento>();
    const avisadas = new Set<string>();
    for (const momento of momentos) {
      const donde = enMedio(momento, medio);
      const pintado = intentarPintar({ ...propiedadesDe(momento, medio), ...SIN_CONTAR_NADA }, donde);
      if (pintado === null) continue;
      const elementos = leerDibujo(pintado);
      const conDato = new Set(elementos.flatMap((uno) => (uno.atributos.has('data-valor') ? uno.pieza : [])));
      for (const { atributos, suDibujo } of elementos) {
        const id = atributos.get('data-pieza');
        if (id === undefined || !conDato.has(id) || avisadas.has(id)) continue;
        const otro = vistos.get(suDibujo) ?? momento;
        vistos.set(suDibujo, otro);
        const [antes, ahora] = [otro, momento].map(
          ({ instante }) => examinador.examinar(instante.estado, id)?.valor,
        );
        if (antes === ahora) continue;
        avisadas.add(id);
        anotar(
          'valores',
          donde,
          `El dato de «${id}» se ve igual que en ${otro.lugar}, y ha pasado de «${antes}» a «${ahora}»`,
        );
      }
    }
  };

  const revisarViajes = ({ lugar, instante: { sucesos, anterior, estado } }: SuMomento): void => {
    if (dibujo.viajes === undefined || anterior === null) return;
    for (const viaje of dibujo.viajes({ sucesos, anterior, estado })) {
      const { desde, hacia, que, tramo: [inicio, fin] = [0, 1] } = viaje;
      const cual = `El viaje de «${desde}» a «${hacia}»`;
      if (examinador.examinar(anterior, desde) === null) {
        anotar('viajes', lugar, `${cual} sale de una pieza que no estaba en el paso anterior`);
      }
      if (examinador.examinar(estado, hacia) === null) {
        anotar('viajes', lugar, `${cual} llega a una pieza que ya no está`);
      }
      if (que.trim() === '') anotar('viajes', lugar, `${cual} no dice qué se mueve`);
      if (!(inicio >= 0 && inicio < fin && fin <= 1)) {
        anotar('viajes', lugar, `${cual} ocupa el tramo [${inicio}, ${fin}], que no cabe en un paso`);
      }
    }
  };

  /** Los botones que pone el banco con lo que dice `acciones`. */
  const revisarAcciones = ({ lugar, instante: { estado } }: SuMomento): void => {
    for (const accion of dibujo.acciones?.(estado) ?? []) {
      if (diferencia(examinador, estado, motor.reducir(estado, accion).estado) !== null) continue;
      const descripcion = motor.describir(accion, estado);
      anotar('acciones', lugar, `Se ofrece «${descripcion}», que ahora no cambia ninguna pieza`);
    }
  };

  const recorrer = (
    escena: Escenario<Configuracion, Estado, Accion>,
    donde: string,
    estados: number,
  ): readonly SuMomento[] => {
    const intento = intentar(() =>
      momentosDe(motor, escena, (estado) => dibujo.acciones?.(estado) ?? [], estados),
    );
    if (!intento.ok) {
      anotar('dibujo', donde, `La mesa falla: ${mensajeDe(intento.error)}`);
      return [];
    }
    return intento.valor.map((momento) => congelar(momento));
  };

  const revisarEscena = (escena: Escenario<Configuracion, Estado, Accion>, estados: number): void => {
    const momentos = recorrer(escena, `escena «${escena.id}»`, estados);
    for (const momento of momentos) {
      const intento = intentar(() => {
        revisarViajes(momento);
        revisarAcciones(momento);
      });
      if (!intento.ok) anotar('dibujo', momento.lugar, `El dibujo falla: ${mensajeDe(intento.error)}`);
    }
    for (const medio of MEDIOS) {
      const dibujados = momentos.filter((momento) => revisarMomento(momento, medio));
      revisarCambios(dibujados, medio);
      revisarDatos(dibujados, medio);
    }
    const [partida] = momentos;
    if (partida === undefined) return;
    // Todas las piezas que salen en la escena, cada una en el primer momento en el que está.
    const miradas = new Set<string>();
    for (const momento of momentos) {
      const suyas = examinador.todas(momento.instante.estado).map(({ id }) => id);
      if (suyas.every((id) => miradas.has(id))) continue;
      for (const id of suyas) miradas.add(id);
      revisarEncendidas(momento);
    }
    const cerrada = { ...propiedadesDe(partida, 'pantalla'), actuar: null, irA: null };
    intentarPintar(cerrada, `${partida.lugar}, con la pregunta sin contestar`);
  };

  const revisarAjustes = ({ comparar: _, ...escena }: Escenario<Configuracion, Estado, Accion>): void => {
    const configuracion = congelar(copiar(escena.configuracion));
    for (const ajuste of dibujo.ajustes ?? []) {
      const lugar = `escena «${escena.id}», ajuste «${ajuste.id}»`;
      const intento = intentar(() => {
        if (esDeOtraEscena(ajuste, configuracion)) return [];
        return probarAjuste(ajuste, configuracion, (mensaje) => {
          anotar('ajustes', lugar, mensaje);
        });
      });
      if (!intento.ok) {
        anotar('ajustes', lugar, `Falla: ${mensajeDe(intento.error)}`);
        continue;
      }
      for (const { valor, configuracion: nueva } of intento.valor) {
        const donde = `${lugar} en «${valor}»`;
        const suya = { ...escena, configuracion: nueva };
        for (const momento of recorrer(suya, donde, ESTADOS_POR_AJUSTE).slice(0, ESTADOS_POR_AJUSTE)) {
          revisarMomento({ ...momento, lugar: `${donde}, paso ${momento.instante.paso}` }, 'pantalla');
        }
      }
    }
  };

  return { revisarEscena, revisarAjustes };
}

/** Los defectos de una vista, o una lista vacía. */
export function revisarVista(
  { usar }: VistaRegistrada,
  { estados = ESTADOS }: OpcionesDeRevisionDeVista = {},
): readonly DefectoDeVista[] {
  return usar((mesa, dibujo) => {
    const { defectos, anotar } = crearLibreta();
    const { revisarEscena, revisarAjustes } = crearRevisorDeVista(mesa, dibujo, anotar);
    const nombres = mesa.escenarios.map(({ id }) => id);
    const ajustables = escenasConAjustes(dibujo, nombres, anotar);
    for (const escena of mesa.escenarios) {
      revisarEscena(escena, estados);
      if (ajustables.includes(escena.id)) revisarAjustes(escena);
    }
    return defectos;
  });
}
