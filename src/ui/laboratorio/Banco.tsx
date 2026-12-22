/**
 * El banco: lo que rodea a cualquier simulación del libro, sea la mesa de un laboratorio o un instrumento.
 *
 * Aquí no se decide nada del modelo ni de cómo se dibuja. Lo que ocurre lo calcula el motor, por qué punto
 * va la historia lo sabe el reproductor y el dibujo es de la vista. El banco une las tres cosas con los dedos
 * del lector.
 */
import { useEffect, useId, useReducer, useRef, useState, useSyncExternalStore } from 'react';
import type { KeyboardEvent, MouseEvent, PointerEvent } from 'react';
import { crearExaminador } from '#aplicacion/laboratorio/examen.ts';
import {
  crearReproductor,
  duracion,
  esperaRespuesta,
  instantes,
  momentoDe,
} from '#aplicacion/laboratorio/reproductor.ts';
import type { Instante } from '#aplicacion/laboratorio/reproductor.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import type { Elemento } from '#dominio/conexiones/conexiones.ts';
import { mismoDato } from '#dominio/laboratorios/nucleo/datos.ts';
import type { Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { canal } from '../armazon/canal.ts';
import { Marcado } from '../texto/Marcado.tsx';
import { Ajustes } from './Ajustes.tsx';
import { Apuesta } from './Apuesta.tsx';
import type { RespuestaDeEscena } from './Apuesta.tsx';
import { sinMarcas } from './atributos.ts';
import { Ficha } from './Ficha.tsx';
import { Lienzos } from './Lienzos.tsx';
import type { Arrastre } from './Lienzos.tsx';
import { Mandos } from './Mandos.tsx';
import { vecinaEnOrden, vecinaHacia } from './rumbo.ts';
import type { Rumbo } from './rumbo.ts';
import { avisoDeFuturo, CIERRES, rotuloDePaso, SIN_EMPEZAR } from './textos.ts';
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
const CONTROLES = 'button, a, input, select, textarea, label, [data-accion]';

interface Eleccion {
  readonly pista: number;
  readonly id: IdPieza;
  /** El otro extremo, si lo que se ha tocado es una flecha. */
  readonly hacia: IdPieza | null;
}

interface PropsDeEscena<Configuracion, Estado, Accion, Suceso> {
  readonly mesa: Mesa<Configuracion, Estado, Accion, Suceso>;
  readonly dibujo: Dibujo<Configuracion, Estado, Accion, Suceso>;
  readonly escena: string;
  readonly respuesta: RespuestaDeEscena | null;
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
  const mandos = useRef<HTMLDivElement>(null);

  const alTocar = (cual: number, evento: MouseEvent<HTMLElement>): void => {
    const tocada = piezaTocada(evento.target, evento.currentTarget);
    const id = tocada?.getAttribute('data-pieza') ?? tocada?.getAttribute('data-desde') ?? null;
    if (id === null) return;
    const hacia = tocada?.getAttribute('data-hacia') ?? null;
    const laMisma = eleccion?.id === id && eleccion.pista === cual && eleccion.hacia === hacia;
    elegir(laMisma ? null : { pista: cual, id, hacia });
  };

  const alPasar = (evento: PointerEvent<HTMLElement>): void => {
    if (evento.pointerType === 'touch') return;
    senalar(piezaTocada(evento.target, evento.currentTarget)?.getAttribute('data-pieza') ?? null);
  };

  const recorrer = (cual: number, evento: KeyboardEvent<HTMLElement>): void => {
    const { currentTarget: lienzo, target: objetivo, key: tecla } = evento;
    if (!(objetivo instanceof Element) || evento.ctrlKey || evento.altKey || evento.metaKey) return;
    const actual = objetivo.getAttribute('data-pieza');
    if (objetivo !== lienzo && actual === null) return;
    if ((tecla === 'Enter' || tecla === ' ') && actual !== null && !(objetivo instanceof HTMLButtonElement)) {
      evento.preventDefault();
      elegir(
        eleccion?.id === actual && eleccion.pista === cual ? null : { pista: cual, id: actual, hacia: null },
      );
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
    const cajas = [...elementos].map(([id, elemento]) => {
      const { x, y, width: ancho, height: alto } = elemento.getBoundingClientRect();
      return { id, x, y, ancho, alto };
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
    else if (evento.key === 'Escape' && eleccion !== null) elegir(null);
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
  const queHacer = ({
    estado,
  }: Instante<Configuracion, Estado, Accion, Suceso>): readonly {
    readonly accion: Accion;
    readonly texto: string;
  }[] => {
    const alternativas = motor.alternativas?.(estado) ?? [];
    // Con una sola alternativa no hay nada que elegir: es lo que hace «Adelante».
    const elegibles = alternativas.length > 1 ? alternativas : [];
    const demas = (dibujo.acciones?.(estado) ?? []).filter(
      (accion) => !elegibles.some((una) => mismoDato(una, accion)),
    );
    return [...elegibles, ...demas].map((accion) => ({ accion, texto: motor.describir(accion, estado) }));
  };

  const narraciones = vistas.map((instante, cual) => {
    const haDadoUnPaso = marca === 0 || marcas[marca]?.[cual] !== marcas[marca - 1]?.[cual];
    const cierre = alFinal || instante.paso === pistas[cual]?.pasos.length ? pistas[cual]?.cierre : undefined;
    return {
      rotulo: rotulos?.[cual] ?? null,
      texto: narracionDe(instante),
      haDadoUnPaso,
      cierre: cierre === undefined || cierre === 'calculando' || cerrada ? null : cierre,
      posibles: cerrada ? [] : queHacer(instante),
    };
  });
  const narracion = narraciones
    .map(({ rotulo: suyo, texto }) => (suyo === null ? texto : `${suyo}: ${texto}`))
    .join(' ');

  const ajustables = dibujo.ajustables ?? ['libre'];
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

  return (
    // Las teclas del banco valen con el foco en cualquiera de sus controles, que son los que lo reciben.
    <div className="banco" role="group" aria-labelledby={titulo} onKeyDown={alTeclear}>
      <div className="banco__cabeza">
        <p className="banco__titulo" id={titulo}>
          <Marcado texto={escena.titulo} />
        </p>
        <p className="banco__invitacion">
          <Marcado texto={escena.invitacion} />
        </p>
      </div>
      {prediccion !== undefined && respuesta !== null && !reproduccion.aMedida && (
        <Apuesta
          pregunta={prediccion.pregunta}
          opciones={prediccion.opciones}
          limite={prediccion.hastaElHorizonte === true ? escena.horizonte : null}
          apuesta={apuesta}
          respuesta={respuesta}
          abierta={respuestaPedida || (alFinal && !cerrada)}
          alApostar={(opcion) => {
            ordenar({ tipo: 'contestar', opcion });
          }}
          alAbrir={() => {
            pedirRespuesta(true);
          }}
        />
      )}
      {dibujo.ajustes !== undefined && ajustables.includes(escena.id) && primera !== undefined && (
        <Ajustes
          ajustes={dibujo.ajustes}
          configuracion={primera.configuracion}
          alCambiar={(cambiar) => {
            ordenar({
              tipo: 'configurar',
              configuraciones: pistas.map(({ configuracion }) => cambiar(configuracion)),
            });
          }}
        />
      )}
      <div className="banco__mesa" data-dos={comparada ? '' : undefined}>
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
            mandos.current?.style.setProperty('--avance', String(total === 0 ? 0 : posicion / total));
          }}
        />
        <Mandos
          reproduccion={reproduccion}
          cerrada={cerrada}
          rotulo={rotulo}
          narracion={sinMarcas(narracion)}
          contenedor={mandos}
          ordenar={(orden) => {
            dejarAnunciar(true);
            ordenar(orden);
          }}
          alArrastrar={(posicion) => {
            arrastre.current?.mover(Math.min(posicion, marcas.length - 1));
            ordenar({ tipo: 'ir', marca: posicion });
          }}
          alSoltar={() => {
            dejarAnunciar(true);
            arrastre.current?.soltar();
          }}
        />
        <div className="banco__lado">
          <div className="banco__narracion">
            <p className="banco__paso">{rotulo}</p>
            {!cerrada && (
              <div className="banco__relatos">
                {narraciones.map(({ rotulo: suyo, texto, haDadoUnPaso, cierre, posibles }, cual) => (
                  <div key={cual} className="banco__relato" data-en-espera={haDadoUnPaso ? undefined : ''}>
                    <p>
                      {suyo !== null && <span className="banco__rotulo">{suyo}. </span>}
                      <Marcado texto={texto} />
                    </p>
                    {cierre !== null && <p className="banco__cierre">{CIERRES[cierre]}</p>}
                    {posibles.length > 0 && (
                      <ul className="banco__acciones" aria-label="Lo que puede ocurrir ahora">
                        {posibles.map(({ accion, texto: rotuloDeAccion }) => (
                          <li key={rotuloDeAccion}>
                            <button
                              type="button"
                              className="banco-boton"
                              onClick={() => {
                                actuar(cual, accion);
                              }}
                            >
                              <Marcado texto={rotuloDeAccion} />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                ))}
              </div>
            )}
            {alFinal && !cerrada && pistas.some(({ cierre }) => cierre === 'cortada') && (
              <button
                type="button"
                className="banco-boton"
                onClick={() => {
                  ordenar({ tipo: 'seguir' });
                }}
              >
                Seguir
              </button>
            )}
            {aviso?.clase === 'futuro-cambiado' && (
              <p className="banco__aviso">{avisoDeFuturo(aviso.decisiones)}</p>
            )}
            {aviso?.clase === 'no-procede' && (
              <p className="banco__aviso">
                <Marcado texto={aviso.sucesos.map((suceso) => motor.narrar(suceso).texto).join(' ')} />
              </p>
            )}
          </div>
          {eleccion !== null && elegida !== null && pistaElegida !== undefined && (
            <Ficha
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
                elegir({ pista: eleccion.pista, id, hacia: null });
              }}
              alSenalar={senalar}
              alIr={(paso) => {
                const destino = marcas.findIndex((lugares) => lugares[eleccion.pista] === paso);
                ordenar({ tipo: 'ir', marca: destino });
              }}
              alCerrar={() => {
                elegir(null);
              }}
            />
          )}
        </div>
      </div>
      {/* Mientras se reproduce no se lee cada paso: taparía al siguiente. Al parar, se lee dónde ha quedado. */}
      <p className="solo-lector" role="status">
        {anunciar && sentido === 0 && !cerrada ? `${rotulo}. ${sinMarcas(narracion)}` : ''}
      </p>
      <Invariantes
        invariantes={motor.invariantes.map(({ nombre, seCumple }) => ({
          nombre,
          rotoEn: vistas.flatMap(({ estado }, cual) => (seCumple(estado) ? [] : [rotulos?.[cual] ?? ''])),
        }))}
      />
    </div>
  );
}

function Invariantes({
  invariantes,
}: {
  readonly invariantes: readonly { readonly nombre: string; readonly rotoEn: readonly string[] }[];
}) {
  return (
    <ul className="banco__invariantes" aria-label="Lo que la teoría dice que siempre se cumple">
      {invariantes.map(({ nombre, rotoEn }) => (
        <li key={nombre} data-roto={rotoEn.length > 0 ? '' : undefined}>
          <span className="banco__sello">{rotoEn.length > 0 ? 'Se ha roto' : 'Se cumple'}</span>{' '}
          <span>
            <Marcado texto={nombre} />
            {rotoEn.some((rotulo) => rotulo !== '') && ` (${rotoEn.join(' y ')})`}
          </span>
        </li>
      ))}
    </ul>
  );
}

export interface PropsDeBanco {
  readonly registrada: VistaRegistrada;
  readonly escena: string;
  /** La respuesta de la pregunta de cada escena que la tiene, calculada al construir. */
  readonly respuestas: Readonly<Record<string, RespuestaDeEscena>>;
  /** Escenas entre las que se puede cambiar. En un capítulo, solo la que se cita. */
  readonly escenas?: readonly string[];
}

export function Banco({ registrada, escena: inicial, respuestas, escenas = [] }: PropsDeBanco) {
  const [escena, cambiar] = useState(inicial);
  return registrada.usar((mesa, dibujo) => (
    <>
      {escenas.length > 1 && (
        <div className="banco-escenas" role="group" aria-label="Escenas">
          {mesa.escenarios
            .filter(({ id }) => escenas.includes(id))
            .map(({ id, titulo }) => (
              <button
                key={id}
                type="button"
                className="banco-boton"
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
      />
    </>
  ));
}
