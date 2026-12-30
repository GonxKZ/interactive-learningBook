/** Lo que hay debajo de la tapa de una puerta. En un teléfono, sus entradas se mueven desde la propia hoja. */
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
import { Hoja } from './Hoja.tsx';
import type { Modo } from './Hoja.tsx';
import { bitEn, nodoEn } from './mirada.ts';
import type { Mirada } from './mirada.ts';
import { medidasDe } from './medidas.ts';
import { Palanca } from './Palanca.tsx';
import { Piezas } from './Piezas.tsx';

/** Con más entradas no caben en fila, y cada caja recibe las suyas en sus propios bornes. */
const PALANCAS_AL_PIE = 4;

interface Props {
  readonly mirada: Mirada;
  readonly anterior: Estado | null;
  /** Vacía, el circuito entero: así se enseña uno que a su vez está dentro de otra cosa. */
  readonly ruta: string;
  readonly modo: Modo;
  /** Lo que dice la solapa. Por omisión, lo que es la caja. */
  readonly rotulo?: { readonly nombre: string; readonly valor: string };
  /** Sus entradas no son de nadie: vienen de fuera, y aquí solo se miran. */
  readonly sinPalancas?: boolean;
  readonly pieza: Tocable;
  readonly planoDe: (tablero: Tablero, opciones: Opciones) => Plano;
  /** Mueve una entrada del circuito, o `null` si ahora no se puede. */
  readonly poner: ((entrada: string, mv: number) => void) | null;
  readonly alCerrar: () => void;
  readonly alAbrir: (ruta: string) => void;
}

export function Dentro(props: Props) {
  const { mirada, anterior, ruta, modo, pieza, planoDe, poner, alCerrar, alAbrir } = props;
  const { rotulo, sinPalancas = false } = props;
  const { estado } = mirada;
  const tablero = tableroEn(estado, ruta);
  if (tablero === null) return null;
  /** La entrada del circuito que llega a cada borne, si le llega derecha. */
  const entradaDe = (borne: string): string | null => {
    const nodo = nodoEn(mirada, ruta, borne);
    return estado.tablero.entradas.find((entrada) => nodoEn(mirada, '', entrada) === nodo) ?? null;
  };
  const seMueve = modo === 'entera' && !sinPalancas;
  const conPalanca = seMueve ? tablero.entradas.filter((borne) => entradaDe(borne) !== null) : [];
  const enBornes = new Set(conPalanca.map(entradaDe));
  const alPie =
    seMueve && estado.tablero.entradas.length <= PALANCAS_AL_PIE
      ? estado.tablero.entradas.filter((entrada) => !enBornes.has(entrada))
      : [];
  const plano = planoDe(tablero, { bordes: 'puertos', palancas: conPalanca });
  const viva = rotulo ?? examinar(estado, ruta);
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
    <Hoja
      ruta={ruta}
      modo={modo}
      nombre={nombre}
      valor={viva?.valor ?? ''}
      medidas={medidasDe(plano, modo === 'entera' ? 222 : undefined)}
      pieza={pieza}
      alCerrar={alCerrar}
      {...(alPie.length > 0 && {
        pie: alPie.map((entrada) =>
          palanca({ nombre: entrada, en: [0, 0], lado: 'izquierda' }, entrada, true),
        ),
      })}
    >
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
            alAbrir={alAbrir}
          />
        </svg>
        {plano.entradas
          .filter(({ nombre }) => conPalanca.includes(nombre))
          .map((puerto) => palanca(puerto, entradaDe(puerto.nombre) ?? puerto.nombre))}
      </div>
    </Hoja>
  );
}
