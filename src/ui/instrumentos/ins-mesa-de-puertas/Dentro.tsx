/**
 * Lo que hay debajo de la tapa de una puerta. Con sitio, la hoja sale al lado de la mesa y dos líneas la unen con su
 * puerta, como una lupa. En un teléfono ocupa el dibujo entero, y las entradas se mueven desde ella.
 */
import { useEffect, useLayoutEffect, useRef } from 'react';
import type { ReactNode } from 'react';
import type { Tablero } from '#dominio/circuitos/red.ts';
import { tableroEn } from '#dominio/instrumentos/ins-mesa-de-puertas/nombres.ts';
import { examinar, salidasPorLlegar } from '#dominio/instrumentos/ins-mesa-de-puertas/piezas.ts';
import type { Estado } from '#dominio/instrumentos/ins-mesa-de-puertas/tipos.ts';
import { cifra } from '#dominio/instrumentos/ins-mesa-de-puertas/textos.ts';
import { sinMarcas } from '../../laboratorio/atributos.ts';
import { PISTA } from './geometria.ts';
import type { Opciones, Plano, Puerto } from './geometria.ts';
import { Hilos } from './Hilos.tsx';
import type { Tocable } from './Hilos.tsx';
import { bitEn, nodoEn } from './mirada.ts';
import type { Mirada } from './mirada.ts';
import { medidasDe } from './medidas.ts';
import { Palanca } from './Palanca.tsx';
import { Piezas } from './Piezas.tsx';

/** Al construir no hay página que medir, y React avisaría de que este efecto no hace nada. */
const useEfectoDeDibujo = typeof document === 'undefined' ? useEffect : useLayoutEffect;

export type Modo = 'lupa' | 'entera';

/** Con más entradas no caben en fila, y cada caja recibe las suyas en sus propios bornes. */
const PALANCAS_AL_PIE = 4;

interface Props {
  readonly mirada: Mirada;
  readonly anterior: Estado | null;
  readonly ruta: string;
  readonly modo: Modo;
  readonly pieza: Tocable;
  readonly planoDe: (tablero: Tablero, opciones: Opciones) => Plano;
  /** Mueve una entrada del circuito, o `null` si ahora no se puede. */
  readonly poner: ((entrada: string, mv: number) => void) | null;
  readonly alCerrar: () => void;
}

export function Dentro({ mirada, anterior, ruta, modo, pieza, planoDe, poner, alCerrar }: Props) {
  const { estado } = mirada;
  const tablero = tableroEn(estado, ruta);
  if (tablero === null) return null;
  /** La entrada del circuito que llega a cada borne, si le llega derecha. */
  const entradaDe = (borne: string): string | null => {
    const nodo = nodoEn(mirada, ruta, borne);
    return estado.tablero.entradas.find((entrada) => nodoEn(mirada, '', entrada) === nodo) ?? null;
  };
  const conPalanca = modo === 'entera' ? tablero.entradas.filter((borne) => entradaDe(borne) !== null) : [];
  const enBornes = new Set(conPalanca.map(entradaDe));
  const alPie =
    modo === 'entera' && estado.tablero.entradas.length <= PALANCAS_AL_PIE
      ? estado.tablero.entradas.filter((entrada) => !enBornes.has(entrada))
      : [];
  const plano = planoDe(tablero, { bordes: 'puertos', palancas: conPalanca });
  const viva = examinar(estado, ruta);
  const nombre = sinMarcas(viva?.nombre ?? ruta);
  const porLlegar = salidasPorLlegar(estado, ruta);
  const palanca = (puerto: Puerto, entrada: string, suelta = false): ReactNode => (
    <Palanca
      key={entrada}
      puerto={{ ...puerto, nombre: entrada }}
      suelta={suelta}
      mv={estado.entradas[entrada] ?? 0}
      poner={
        poner === null
          ? null
          : (mv) => {
              poner(entrada, mv);
            }
      }
    />
  );
  return (
    <div
      className="puertas__encima"
      data-modo={modo}
      style={medidasDe(plano, modo === 'entera' ? 222 : undefined)}
    >
      <div className="puertas__abierta" data-ruta={ruta} data-con-pie={alPie.length > 0 ? '' : undefined}>
        <div className="puertas__solapa">
          <button type="button" aria-label={`Cerrar ${nombre}`} onClick={alCerrar} />
          <span className="puertas__quien" {...pieza(ruta)}>
            <b>{nombre}</b> <span data-valor>{viva?.valor}</span>
          </span>
        </div>
        <div className="puertas__hoja banco__desliza">
          <div className="puertas__plano">
            <svg className="puertas__dibujo" viewBox={`0 0 ${plano.ancho * PISTA} ${plano.alto * PISTA}`}>
              <Hilos mirada={mirada} ruta={ruta} plano={plano} pieza={pieza} conLetreros={false} />
              {[...plano.entradas, ...plano.salidas]
                .filter(({ nombre }) => !conPalanca.includes(nombre))
                .map(({ nombre: borne, en: [x, y], lado }) => (
                  <g
                    key={borne}
                    className="puertas__puerto"
                    data-pendiente={porLlegar.includes(borne) ? '' : undefined}
                    transform={`translate(${x * PISTA} ${y * PISTA})`}
                  >
                    <circle className="puertas__ojal" r={4} />
                    <text x={lado === 'derecha' ? 9 : -9} data-lado={lado}>
                      {borne} <tspan>{cifra(bitEn(mirada, nodoEn(mirada, ruta, borne)))}</tspan>
                    </text>
                  </g>
                ))}
              <Piezas
                mirada={mirada}
                anterior={anterior}
                ruta={ruta}
                plano={plano}
                pieza={pieza}
                abierta={null}
              />
            </svg>
            {plano.entradas
              .filter(({ nombre }) => conPalanca.includes(nombre))
              .map((puerto) => palanca(puerto, entradaDe(puerto.nombre) ?? puerto.nombre))}
          </div>
        </div>
        {alPie.length > 0 && (
          <div className="puertas__pie">
            {alPie.map((entrada) =>
              palanca({ nombre: entrada, en: [0, 0], lado: 'izquierda' }, entrada, true),
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/** Las dos líneas de la lupa, de las esquinas de la puerta a las de la hoja. */
export function Lineas({ ruta }: { readonly ruta: string }) {
  const lienzo = useRef<SVGSVGElement>(null);
  const [puerta = ''] = ruta.split('/');
  useEfectoDeDibujo(() => {
    const svg = lienzo.current;
    const raiz = svg?.parentElement;
    if (svg === null || raiz === null || raiz === undefined) return undefined;
    const trazar = (): void => {
      const caja = raiz.querySelector(
        `.puertas__mesa [data-caja="${CSS.escape(puerta)}"] > .puertas__cartulina`,
      );
      const hoja = raiz.querySelector<HTMLElement>('.puertas__abierta');
      const linea = svg.firstElementChild;
      if (caja === null || hoja === null || linea === null) return;
      const origen = raiz.getBoundingClientRect();
      const de = caja.getBoundingClientRect();
      // Lo que mide sin contar que está saliendo.
      const marco = hoja.offsetParent?.getBoundingClientRect() ?? origen;
      const [x, y] = [marco.x - origen.x + hoja.offsetLeft, marco.y - origen.y + hoja.offsetTop];
      const desde = de.right - origen.x;
      linea.setAttribute(
        'd',
        `M${desde} ${de.top - origen.y}L${x} ${y}M${desde} ${de.bottom - origen.y}L${x} ${y + hoja.offsetHeight}`,
      );
    };
    trazar();
    const vigia = new ResizeObserver(trazar);
    vigia.observe(raiz);
    return () => {
      vigia.disconnect();
    };
  }, [puerta, ruta]);
  return (
    <svg ref={lienzo} className="puertas__lineas" aria-hidden="true">
      <path />
    </svg>
  );
}
