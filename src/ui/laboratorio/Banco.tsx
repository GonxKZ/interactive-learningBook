/**
 * El banco: lo que rodea a cualquier simulación del libro, sea la mesa de un laboratorio o un instrumento.
 *
 * Aquí no se decide nada del modelo ni de cómo se dibuja. Lo que ocurre lo calcula el motor, por qué punto
 * va la historia lo sabe el reproductor y el dibujo es de la vista. El banco une las tres cosas con los dedos
 * del lector.
 */
import { useEffect, useId, useReducer, useRef, useState, useSyncExternalStore } from 'react';
import type { KeyboardEvent, MouseEvent, PointerEvent } from 'react';
import { crearExaminador, historiaDePieza } from '#aplicacion/laboratorio/examen.ts';
import {
  crearReproductor,
  duracion,
  esperaRespuesta,
  instantes,
  momentoDe,
} from '#aplicacion/laboratorio/reproductor.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Elemento } from '#dominio/conexiones/conexiones.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { canal } from '../armazon/canal.ts';
import { anchoQuePiden } from '../libro/papel/lenguetas.ts';
import { Rueda } from '../libro/papel/Rueda.tsx';
import { Tira } from '../libro/papel/Tira.tsx';
import { Marcado } from '../texto/Marcado.tsx';
import { Ajustes } from './Ajustes.tsx';
import { Apuesta } from './Apuesta.tsx';
import type { RespuestaDeEscena } from './Apuesta.tsx';
import { sinMarcas } from './atributos.ts';
import { seDesliza } from './desliza.ts';
import { Ficha } from './Ficha.tsx';
import { Apilado, Invariantes, Recado, Relatos } from './Leyenda.tsx';
import { esDelLector, Lienzos, useEfectoDeDibujo } from './Lienzos.tsx';
import type { Arrastre } from './Lienzos.tsx';
import { ajustesEn, losQueMasOcupan, momentoMasLargo, posiblesEn, relatosDe } from './relato.ts';
import { vecinaEnOrden, vecinaHacia } from './rumbo.ts';
import type { Rumbo } from './rumbo.ts';
import { sitioDeLaNota } from './sitio-de-la-nota.ts';
import type { Tramo } from './sitio-de-la-nota.ts';
import { avisoDeFuturo, elRotuloMasLargo, ESTA_ES_TU_HISTORIA, rotuloDePaso, SIN_EMPEZAR } from './textos.ts';
import type { Caja } from './toma.ts';
import { cajaEn, juntar, trozoCon, trozosDe } from './trozos.ts';
import type { Dibujo, VistaRegistrada } from './vista.ts';

/** Lo que dura un paso a velocidad normal: da tiempo a leer lo que ha ocurrido. */
const MILISEGUNDOS_POR_PASO = 1100;

const RUMBOS: Readonly<Record<string, Rumbo>> = {
  ArrowUp: 'arriba',
  ArrowDown: 'abajo',
  ArrowLeft: 'izquierda',
  ArrowRight: 'derecha',
};

/** Las que recorren el dibujo entero, pieza a pieza. */
const EN_ORDEN: Readonly<Record<string, 1 | -1>> = { PageDown: 1, PageUp: -1 };

/** Lo que ya responde por su cuenta dentro de un dibujo: un clic ahí actúa, no abre una ficha. */
const CONTROLES = 'button, a, input, select, textarea, label';

interface Eleccion {
  readonly pista: number;
  readonly id: IdPieza;
  /** El otro extremo, si lo que se ha tocado es una flecha. */
  readonly hacia: IdPieza | null;
  /** Se ha llegado con el teclado o desde otra nota: quien lee tiene que estar dentro de esta. */
  readonly entrar: boolean;
}

interface PropsDeEscena<Configuracion, Estado, Accion, Suceso> {
  readonly mesa: Mesa<Configuracion, Estado, Accion, Suceso>;
  readonly dibujo: Dibujo<Configuracion, Estado, Accion, Suceso>;
  readonly escena: string;
  readonly respuesta: RespuestaDeEscena | null;
  /** Las de cada historia a las que hay que guardar sitio. */
  readonly opciones: readonly (readonly string[])[];
}

const dibujoEn = (lamina: HTMLElement | null, { pista }: Eleccion): HTMLElement | null =>
  lamina?.querySelectorAll<HTMLElement>('.banco__dibujo')[pista] ?? null;

const piezaEn = (lamina: HTMLElement | null, eleccion: Eleccion): HTMLElement | SVGElement | null =>
  dibujoEn(lamina, eleccion)?.querySelector<HTMLElement | SVGElement>(
    `[data-pieza="${CSS.escape(eleccion.id)}"]`,
  ) ?? null;

/** La página del libro, sin sus márgenes, contada desde esa altura. */
function paginaDesde(lamina: HTMLElement, y: number): Tramo | null {
  const paginas = lamina.closest('.paginas');
  if (paginas === null) return null;
  const { top, bottom } = paginas.getBoundingClientRect();
  const { paddingTop, paddingBottom } = getComputedStyle(paginas);
  return {
    desde: top + Number.parseFloat(paddingTop) - y,
    hasta: bottom - Number.parseFloat(paddingBottom) - y,
  };
}

/**
 * Pega la nota en la página de su pieza, donde se vea entera sin taparla ni tapar lo que mueve la historia. Los sitios
 * se cuentan desde el principio del trozo de lámina que está en esa página.
 */
function colocarNota(lamina: HTMLElement | null, nota: HTMLElement | null, eleccion: Eleccion): void {
  if (lamina === null || nota === null) return;
  const trozos = trozosDe(lamina);
  const cajaDe = (elemento: Element | null): Caja | null =>
    elemento === null ? null : cajaEn(trozos, trozosDe(elemento));
  const pieza = cajaDe(piezaEn(lamina, eleccion));
  const mirada = pieza ?? cajaDe(dibujoEn(lamina, eleccion));
  const suyo = mirada === null ? null : trozoCon(trozos, mirada);
  if (suyo === null) return;
  const { trozo, antes } = suyo;
  // Sin contar el giro con el que se pega, que aún puede estar a medias.
  const izquierda = trozo.x + Number.parseFloat(getComputedStyle(nota).left);
  const derecha = izquierda + nota.offsetWidth;
  /** Lo que queda a un lado no lo puede tapar. */
  const enSuColumna = (caja: Caja | null): Tramo | null => {
    if (caja === null || caja.x + caja.ancho <= izquierda || derecha <= caja.x) return null;
    return { desde: caja.y - trozo.y, hasta: caja.y + caja.alto - trozo.y };
  };
  const cinta = nota.querySelector<HTMLElement>('.nota__cinta')?.offsetTop ?? 0;
  const arriba = sitioDeLaNota({
    alto: trozo.alto,
    pagina: paginaDesde(lamina, trozo.y),
    aLaVista: { desde: -trozo.y, hasta: document.documentElement.clientHeight - trozo.y },
    nota: nota.offsetHeight,
    cinta: Math.max(0, -cinta),
    pieza: enSuColumna(pieza),
    mandos: ['.tira', '.rueda'].flatMap((mando) => enSuColumna(cajaDe(lamina.querySelector(mando))) ?? []),
  });
  nota.style.setProperty('--arriba', `${antes + arriba}px`);
}

/** Si algo está en una de las páginas del libro que se ven. */
function estaEnLaPagina(elemento: Element | null, libro: Element | null): boolean {
  const caja = elemento === null ? undefined : trozosDe(elemento)[0];
  const abierto = libro?.getBoundingClientRect();
  if (caja === undefined || abierto === undefined) return true;
  const centro = caja.x + caja.ancho / 2;
  return centro >= abierto.left && centro <= abierto.right;
}

function piezaTocada(objetivo: EventTarget | null, dentroDe: Element): Element | null {
  if (!(objetivo instanceof Element)) return null;
  const control = objetivo.closest(CONTROLES);
  if (control !== null && dentroDe.contains(control) && !control.hasAttribute('data-pieza')) return null;
  const tocada = objetivo.closest('[data-pieza], [data-relacion]');
  return tocada !== null && dentroDe.contains(tocada) ? tocada : null;
}

/** Espera a que el navegador no tenga nada mejor que hacer. */
function enUnRato(hacer: () => void): () => void {
  if (typeof requestIdleCallback === 'undefined') {
    const espera = setTimeout(hacer, 16);
    return () => {
      clearTimeout(espera);
    };
  }
  const espera = requestIdleCallback(hacer, { timeout: 200 });
  return () => {
    cancelIdleCallback(espera);
  };
}

const senaladoEnElCanal = (): Elemento | null => canal.actual().senalado;
const nadaSenalado = (): Elemento | null => null;

function Escena<Configuracion, Estado, Accion, Suceso>({
  mesa,
  dibujo,
  escena: idDeEscena,
  respuesta,
  opciones,
}: PropsDeEscena<Configuracion, Estado, Accion, Suceso>) {
  const { ficha } = mesa;
  const titulo = useId();
  const [examinador] = useState(() => crearExaminador(mesa.motor));
  // El mismo motor, que recuerda lo que ya ha examinado.
  const [motor] = useState(() => ({ ...mesa.motor, examinar: examinador.examinar }));
  const [reproductor] = useState(() => crearReproductor(mesa));
  const [reproduccion, ordenar] = useReducer(reproductor.ordenar, idDeEscena, (id) => reproductor.abrir(id));
  const [eleccion, elegir] = useState<Eleccion | null>(null);
  const [respuestaPedida, pedirRespuesta] = useState(false);
  const [anunciar, dejarAnunciar] = useState(false);

  const { escena, pistas, marca, marcas, sentido, velocidad, calculando, apuesta, aviso } = reproduccion;
  const cerrada = esperaRespuesta(reproduccion);
  const vistas = instantes(reproduccion);
  const alFinal = marca === marcas.length - 1 && !calculando;
  const comparada = pistas.length > 1;
  // Quien ha llegado al final ya la ha visto: al volver atrás para comprobarla, la respuesta sigue a la vista.
  if (alFinal && !cerrada && !reproduccion.aMedida && !respuestaPedida) pedirRespuesta(true);

  const prefijo = `pieza:${ficha.id}#`;
  const senalado = useSyncExternalStore(canal.escuchar, senaladoEnElCanal, nadaSenalado);
  const senalada = senalado?.startsWith(prefijo) === true ? senalado.slice(prefijo.length) : null;
  const senalar = (id: IdPieza | null): void => {
    const elemento: Elemento | null = id === null ? null : `pieza:${ficha.id}#${id}`;
    if (elemento !== canal.actual().senalado) canal.enviar({ tipo: 'senalar', elemento });
  };

  useEffect(() => {
    if (sentido === 0) return undefined;
    const espera = setTimeout(() => {
      ordenar({ tipo: 'latido' });
    }, MILISEGUNDOS_POR_PASO / velocidad);
    return () => {
      clearTimeout(espera);
    };
  }, [sentido, velocidad, marca, marcas.length]);

  useEffect(() => {
    if (!calculando) return undefined;
    return enUnRato(() => {
      ordenar({ tipo: 'calcular' });
    });
  }, [calculando, pistas]);

  const arrastre = useRef<Arrastre>(null);
  /** Siguen a la película sin que React pinte nada. */
  const tira = useRef<HTMLDivElement>(null);
  const rueda = useRef<HTMLDivElement>(null);
  const lamina = useRef<HTMLDivElement>(null);
  const nota = useRef<HTMLDivElement>(null);

  // Al abrirse y en cada paso, que cambia lo que dice la nota y, con ello, lo que mide.
  useEfectoDeDibujo(() => {
    if (eleccion !== null) colocarNota(lamina.current, nota.current, eleccion);
  }, [eleccion, marca]);
  // Al girar el teléfono o cambiar la letra, la lámina se reparte de otra manera entre las páginas. Y al pasar la hoja
  // se quita, como todo lo que está levantado.
  useEfectoDeDibujo(() => {
    const suya = lamina.current;
    if (eleccion === null || suya === null) return undefined;
    const recolocar = (): void => {
      colocarNota(suya, nota.current, eleccion);
    };
    const alQuedarseQuieta = (): void => {
      recolocar();
      if (!estaEnLaPagina(nota.current, libro)) elegir(null);
    };
    const libro = suya.closest('[data-libro]');
    const vigia = new ResizeObserver(recolocar);
    vigia.observe(suya);
    libro?.addEventListener('libro:pagina-quieta', alQuedarseQuieta);
    return () => {
      vigia.disconnect();
      libro?.removeEventListener('libro:pagina-quieta', alQuedarseQuieta);
    };
  }, [eleccion]);
  useEfectoDeDibujo(() => {
    if (eleccion?.entrar === true) nota.current?.focus({ preventScroll: true });
  }, [eleccion]);

  /** Quien estaba leyendo la nota vuelve a la pieza de la que hablaba. */
  const quitarNota = (): void => {
    if (eleccion !== null && nota.current?.contains(document.activeElement) === true) {
      const pieza = piezaEn(lamina.current, eleccion);
      (pieza ?? dibujoEn(lamina.current, eleccion))?.focus({ preventScroll: true });
    }
    elegir(null);
  };

  /**
   * Lo que se acaba de tocar puede desaparecer: una casilla que ya no se puede elegir, un «borra lo último» cuando
   * no queda nada que borrar. Quien va con el teclado sigue en lo que ocupa su sitio o, si no hay nada, en la tira.
   */
  const relevo = useRef<{ readonly primero: string | null } | null>(null);
  const llevarElFoco = (primero: string | null): void => {
    relevo.current = { primero };
  };
  useEfectoDeDibujo(() => {
    const pedido = relevo.current;
    relevo.current = null;
    const actual = document.activeElement;
    if (pedido === null || lamina.current === null) return;
    if (actual !== null && lamina.current.contains(actual) && actual.closest('[data-guardado]') === null)
      return;
    const siguiente =
      pedido.primero === null ? null : lamina.current.querySelector<HTMLElement>(pedido.primero);
    (siguiente ?? lamina.current.querySelector<HTMLElement>('.tira input'))?.focus({ preventScroll: true });
  }, [reproduccion]);

  const alTocar = (cual: number, evento: MouseEvent<HTMLElement>): void => {
    // La vista ya ha hecho algo con ese toque y no quiere que además se abra la nota.
    if (evento.defaultPrevented) return;
    const tocada = piezaTocada(evento.target, evento.currentTarget);
    const id = tocada?.getAttribute('data-pieza') ?? tocada?.getAttribute('data-desde') ?? null;
    if (id === null) return;
    const hacia = tocada?.getAttribute('data-hacia') ?? null;
    const laMisma = eleccion?.id === id && eleccion.pista === cual && eleccion.hacia === hacia;
    // Un clic que no viene del dedo ni del ratón no cuenta pulsaciones.
    elegir(laMisma ? null : { pista: cual, id, hacia, entrar: evento.detail === 0 });
  };

  const alPasar = (evento: PointerEvent<HTMLElement>): void => {
    if (evento.pointerType === 'touch') return;
    senalar(piezaTocada(evento.target, evento.currentTarget)?.getAttribute('data-pieza') ?? null);
  };

  const recorrer = (evento: KeyboardEvent<HTMLElement>): void => {
    const { currentTarget: lienzo, target: objetivo, key: tecla } = evento;
    if (!(objetivo instanceof Element) || evento.ctrlKey || evento.altKey || evento.metaKey) return;
    // Una tira o un campo del dibujo se quedan con sus teclas.
    if (objetivo.matches('input, select, textarea')) return;
    const actual = objetivo.getAttribute('data-pieza');
    if (objetivo !== lienzo && actual === null) return;
    if ((tecla === 'Enter' || tecla === ' ') && actual !== null && !(objetivo instanceof HTMLButtonElement)) {
      evento.preventDefault();
      // El mismo clic que un dedo: si la vista hace algo al tocar la pieza, también lo hace el teclado.
      objetivo.dispatchEvent(new window.MouseEvent('click', { bubbles: true, cancelable: true }));
      return;
    }
    const [rumbo, sentidoEnOrden] = [RUMBOS[tecla], EN_ORDEN[tecla]];
    if (rumbo === undefined && sentidoEnOrden === undefined) return;
    const elementos = new Map<string, HTMLElement | SVGElement>();
    for (const elemento of lienzo.querySelectorAll<HTMLElement | SVGElement>('[data-pieza]')) {
      const id = elemento.getAttribute('data-pieza') ?? '';
      if (!elementos.has(id)) elementos.set(id, elemento);
    }
    const ids = [...elementos.keys()];
    // Si el dibujo sigue en otra página, debajo de lo último de una está lo primero de la siguiente.
    const trozos = trozosDe(lienzo);
    const cajas = [...elementos].flatMap(([id, elemento]) => {
      const caja = cajaEn(trozos, trozosDe(elemento));
      return caja === null ? [] : [{ id, ...juntar(trozos, caja) }];
    });
    let destino = ids[0] ?? null;
    if (actual !== null && sentidoEnOrden !== undefined) destino = vecinaEnOrden(ids, actual, sentidoEnOrden);
    else if (actual !== null && rumbo !== undefined) destino = vecinaHacia(cajas, actual, rumbo);
    evento.preventDefault();
    if (destino !== null) elementos.get(destino)?.focus();
  };

  const alTeclear = (evento: KeyboardEvent<HTMLElement>): void => {
    if (evento.defaultPrevented || evento.ctrlKey || evento.altKey || evento.metaKey) return;
    if (evento.target instanceof Element && evento.target.closest('textarea, select, input[type="text"]'))
      return;
    if (evento.key === ',') ordenar({ tipo: 'atras' });
    else if (evento.key === '.') ordenar({ tipo: 'adelante' });
    else if (evento.key === 'Escape' && eleccion !== null) quitarNota();
    else return;
    evento.preventDefault();
    evento.stopPropagation();
  };

  const rotuloDeLaMarca = rotuloDePaso(
    comparada ? marca : (vistas[0]?.paso ?? 0),
    comparada ? Math.max(marcas.length - 1, marca) : (vistas[0]?.pasos ?? 0),
    momentoDe(motor, reproduccion),
  );
  const rotulo = cerrada ? 'Antes de empezar' : rotuloDeLaMarca;
  const rotulos = escena.comparar?.rotulos;
  const narracionDe = ({ dado, anterior, sucesos }: (typeof vistas)[number]): string =>
    dado === null || anterior === null
      ? SIN_EMPEZAR
      : sucesos.map((suceso) => motor.narrar(suceso).texto).join(' ');
  const ajustes = ajustesEn(dibujo, escena.id);
  // Todo lo que se cuenta en la historia del libro: la leyenda guarda sitio para lo más largo. En la del lector no
  // cambia, porque la lámina no puede crecer mientras se la toca.
  const [guardado] = useState(() => ({
    relatos: pistas.map((pista, cual) => ({
      todos: losQueMasOcupan(relatosDe(motor, dibujo, pista)),
      opciones: opciones[cual] ?? [],
    })),
    paso: elRotuloMasLargo(duracion(reproduccion), momentoMasLargo(motor, pistas)),
  }));
  const relatos = vistas.map((instante, cual) => {
    const cierre = alFinal || instante.paso === pistas[cual]?.pasos.length ? pistas[cual]?.cierre : undefined;
    return {
      rotulo: rotulos?.[cual] ?? null,
      texto: narracionDe(instante),
      enEspera: marca > 0 && marcas[marca]?.[cual] === marcas[marca - 1]?.[cual],
      cierre: cierre === undefined || cierre === 'calculando' ? null : cierre,
      posibles: posiblesEn(motor, dibujo, instante.estado).map((accion) =>
        motor.describir(accion, instante.estado),
      ),
      ...(guardado.relatos[cual] ?? { todos: [], opciones: [] }),
    };
  });
  const narracion = relatos
    .map(({ rotulo: suyo, texto }) => (suyo === null ? texto : `${suyo}: ${texto}`))
    .join(' ');

  const primera = pistas[0];
  const { prediccion } = escena;

  const total = duracion(reproduccion);
  const actuar = (cual: number, accion: Accion): void => {
    dejarAnunciar(true);
    ordenar({ tipo: 'actuar', pista: cual, accion });
  };

  const elegida = eleccion === null ? null : (vistas[eleccion.pista] ?? null);
  const pistaElegida = eleccion === null ? undefined : pistas[eleccion.pista];
  const laOtra = eleccion !== null && comparada ? 1 - eleccion.pista : null;
  const instanteDeLaOtra = laOtra === null ? undefined : vistas[laOtra];

  const mirada =
    eleccion === null || pistaElegida === undefined
      ? null
      : {
          pista: eleccion.pista,
          pasos: historiaDePieza(motor, pistaElegida, eleccion.id, pistaElegida.pasos.length).map(
            ({ paso }) => paso,
          ),
        };
  const cambiada = esDelLector(reproduccion);
  const seCorta = pistas.some(({ cierre }) => cierre === 'cortada');
  let recado = cambiada ? ESTA_ES_TU_HISTORIA : null;
  if (aviso?.clase === 'futuro-cambiado') recado = avisoDeFuturo(aviso.decisiones);
  if (aviso?.clase === 'no-procede')
    recado = aviso.sucesos.map((suceso) => motor.narrar(suceso).texto).join(' ');

  return (
    // Las teclas de la lámina valen con el foco en cualquiera de sus partes, que son las que lo reciben.
    <div
      className="banco"
      role="group"
      aria-labelledby={titulo}
      data-dos={comparada ? '' : undefined}
      // Un título y una frase: el dibujo les deja sitio en su página.
      data-breve={
        prediccion === undefined && ajustes.length === 0 && dibujo.altoFijo !== true ? '' : undefined
      }
      ref={lamina}
      onKeyDown={alTeclear}
      onPointerDown={(evento) => {
        if (evento.pointerType !== 'mouse' && seDesliza(evento.target, 'ancho')) evento.stopPropagation();
      }}
      onWheel={(evento) => {
        const lado = Math.abs(evento.deltaX) > Math.abs(evento.deltaY) ? 'ancho' : 'alto';
        if (!evento.ctrlKey && seDesliza(evento.target, lado)) evento.stopPropagation();
      }}
    >
      <div className="banco__cabeza">
        <p className="banco__titulo" id={titulo}>
          <Marcado texto={escena.titulo} />
        </p>
        <p className="banco__invitacion">
          <Marcado texto={escena.invitacion} />
        </p>
        {prediccion !== undefined && respuesta !== null && (
          <Apuesta
            pregunta={prediccion.pregunta}
            opciones={prediccion.opciones}
            limite={prediccion.hastaElHorizonte === true ? escena.horizonte : null}
            apuesta={apuesta}
            respuesta={respuesta}
            abierta={respuestaPedida}
            deOtraHistoria={reproduccion.aMedida}
            alApostar={(opcion) => {
              if (opcion === null) llevarElFoco(null);
              ordenar({ tipo: 'contestar', opcion });
            }}
            alAbrir={() => {
              pedirRespuesta(true);
            }}
          />
        )}
        {ajustes.length > 0 && primera !== undefined && (
          <Ajustes
            // La pregunta es de la escena tal como está: hasta que se conteste no se toca nada.
            apagados={cerrada}
            ajustes={ajustes}
            configuracion={primera.configuracion}
            alCambiar={(cambiar, moviendo) => {
              ordenar({
                tipo: 'configurar',
                configuraciones: pistas.map(({ configuracion }) => cambiar(configuracion)),
                ...(moviendo === undefined ? {} : { moviendo }),
              });
            }}
          />
        )}
      </div>
      <div className="banco__trozo banco__trozo--hoja">
        <div className="banco__hoja">
          <Lienzos
            dibujo={dibujo}
            examinador={examinador}
            reproduccion={reproduccion}
            cerrada={cerrada}
            atencion={{ elegida: eleccion?.id ?? null, senalada }}
            gestos={{
              alTocar,
              alPasar,
              alSalir: () => {
                senalar(null);
              },
              alTeclear: recorrer,
            }}
            alActuar={actuar}
            alIr={(cual, paso) => {
              const destino = marcas.findIndex((lugares) => (lugares[cual] ?? 0) >= paso);
              ordenar({ tipo: 'ir', marca: destino === -1 ? marcas.length - 1 : destino });
            }}
            ref={arrastre}
            alMover={(posicion) => {
              rueda.current?.style.setProperty('--posicion', String(posicion));
              tira.current?.style.setProperty('--avance', String(total === 0 ? 0 : posicion / total));
              // Ya está todo quieto en la marca elegida: la pieza de la nota puede haber cambiado de sitio.
              if (posicion === marca && eleccion !== null)
                colocarNota(lamina.current, nota.current, eleccion);
            }}
          />
          <Tira
            ref={tira}
            reproduccion={reproduccion}
            cerrada={cerrada}
            rotulo={rotulo}
            narracion={sinMarcas(narracion)}
            mirada={mirada}
            ordenar={(orden) => {
              dejarAnunciar(true);
              ordenar(orden);
            }}
            alArrastrar={(posicion) => {
              arrastre.current?.mover(Math.min(posicion, marcas.length - 1));
              ordenar({ tipo: 'ir', marca: Math.round(posicion) });
            }}
            alSoltar={() => {
              dejarAnunciar(true);
              arrastre.current?.soltar();
            }}
          />
        </div>
      </div>
      <div className="banco__trozo banco__trozo--pie">
        <div className="banco__pie">
          <Rueda
            ref={rueda}
            enMarcha={sentido !== 0}
            alFinal={alFinal && total > 0}
            velocidad={velocidad}
            apagada={cerrada || total === 0}
            alGirar={() => {
              dejarAnunciar(true);
              ordenar(sentido === 0 ? { tipo: 'reproducir', sentido: 1 } : { tipo: 'pausar' });
            }}
            alCambiar={(otra) => {
              ordenar({ tipo: 'velocidad', velocidad: otra });
            }}
          />
          <div className="banco__leyenda">
            <Apilado moldes={<p className="banco__molde-aparte" data-molde={guardado.paso} />}>
              <p className="banco__paso">{rotulo}</p>
            </Apilado>
            <Relatos
              relatos={relatos}
              cerrada={cerrada}
              alElegir={(cual, lugar) => {
                const suyo = vistas[cual];
                const accion = suyo === undefined ? undefined : posiblesEn(motor, dibujo, suyo.estado)[lugar];
                if (accion === undefined) return;
                llevarElFoco(`.banco__relatos > :nth-child(${cual + 1}) .banco__acciones button`);
                actuar(cual, accion);
              }}
            />
            {/* La del lector puede cortarse aunque la del libro acabe: el renglón está siempre. */}
            <p className="banco__seguir" data-guardado={seCorta && alFinal && !cerrada ? undefined : ''}>
              <button
                type="button"
                className="toque"
                onClick={() => {
                  llevarElFoco(null);
                  ordenar({ tipo: 'seguir' });
                }}
              >
                Que siga
              </button>
            </p>
            <Recado
              texto={recado}
              alDeshacer={
                reproduccion.anteriores.length === 0
                  ? null
                  : () => {
                      llevarElFoco(null);
                      ordenar({ tipo: 'deshacer' });
                    }
              }
              alReiniciar={
                cambiada
                  ? () => {
                      llevarElFoco(null);
                      ordenar({ tipo: 'reiniciar' });
                    }
                  : null
              }
            />
          </div>
        </div>
      </div>
      {eleccion !== null && elegida !== null && pistaElegida !== undefined && (
        <Ficha
          key={`${eleccion.pista} ${eleccion.id} ${eleccion.hacia ?? ''}`}
          ref={nota}
          id={eleccion.id}
          motor={motor}
          examinador={examinador}
          pista={pistaElegida}
          paso={elegida.paso}
          estado={elegida.estado}
          matices={ficha.matices ?? []}
          enLaOtra={
            instanteDeLaOtra === undefined || laOtra === null
              ? null
              : { rotulo: rotulos?.[laOtra] ?? '', estado: instanteDeLaOtra.estado }
          }
          resaltada={eleccion.hacia}
          alElegir={(id) => {
            elegir({ pista: eleccion.pista, id, hacia: null, entrar: true });
          }}
          alSenalar={senalar}
          alIr={(paso) => {
            const destino = marcas.findIndex((lugares) => lugares[eleccion.pista] === paso);
            ordenar({ tipo: 'ir', marca: destino });
          }}
          alCerrar={quitarNota}
        />
      )}
      {/* Mientras se reproduce no se lee cada paso: taparía al siguiente. Al parar, se lee dónde ha quedado. */}
      <p className="solo-lector" role="status">
        {anunciar && sentido === 0 && !cerrada ? `${rotulo}. ${sinMarcas(narracion)}` : ''}
      </p>
      <Invariantes
        invariantes={motor.invariantes.map(({ nombre, seCumple }) => ({
          nombre,
          rotoEn: vistas.flatMap(({ estado }, cual) => (seCumple(estado) ? [] : [rotulos?.[cual] ?? ''])),
        }))}
        rotulos={rotulos ?? ['']}
      />
    </div>
  );
}

export interface PropsDeBanco {
  readonly registrada: VistaRegistrada;
  readonly escena: string;
  /** La respuesta de la pregunta de cada escena que la tiene, calculada al construir. */
  readonly respuestas: Readonly<Record<string, RespuestaDeEscena>>;
  /** Las opciones a las que cada historia de cada escena guarda sitio, buscadas al construir. */
  readonly opciones: Readonly<Record<string, readonly (readonly string[])[]>>;
  /** Escenas entre las que se puede cambiar. En un capítulo, solo la que se cita. */
  readonly escenas?: readonly string[];
}

export function Banco({ registrada, escena: inicial, respuestas, opciones, escenas = [] }: PropsDeBanco) {
  const [escena, cambiar] = useState(inicial);
  return registrada.usar((mesa, dibujo) => (
    <>
      {escenas.length > 1 && (
        <div
          className="lenguetas"
          role="group"
          aria-label="Escenas de esta lámina"
          data-piden={anchoQuePiden(
            mesa.escenarios.filter(({ id }) => escenas.includes(id)).map(({ titulo }) => titulo),
          )}
        >
          {mesa.escenarios
            .filter(({ id }) => escenas.includes(id))
            .map(({ id, titulo }) => (
              <button
                key={id}
                type="button"
                className="lengueta"
                aria-pressed={id === escena}
                onClick={() => {
                  cambiar(id);
                }}
              >
                <Marcado texto={titulo} />
              </button>
            ))}
        </div>
      )}
      <Escena
        key={escena}
        mesa={mesa}
        dibujo={dibujo}
        escena={escena}
        respuesta={respuestas[escena] ?? null}
        opciones={opciones[escena] ?? []}
      />
    </>
  ));
}
