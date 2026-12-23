/**
 * Los cables. Cada uno es un tubo: con 3,3 V va lleno, con 0 V está vacío y con 2,6 V se queda a medias. Si nadie lo
 * sujeta, lo que queda dentro está partido, y si tiran de él hacia los dos lados, va a rayas.
 */
import type { ReactNode } from 'react';
import { GND, VDD, type Nodo } from '#dominio/circuitos/red.ts';
import { voltios } from '#dominio/circuitos/tension.ts';
import { cifra } from '#dominio/instrumentos/ins-mesa-de-puertas/textos.ts';
import type { AtributosDePieza } from '../../laboratorio/vista.ts';
import { aspectoDe } from './corriente.ts';
import type { Aspecto } from './corriente.ts';
import type { Medidas } from './medidas.ts';
import { PISTA, trazo } from './geometria.ts';
import type { Plano, Puerto } from './geometria.ts';
import { bitEn, hilosDe, loQueEntra, nodoEn, origenDe } from './mirada.ts';
import type { Cambio, HiloEnTablero, Mirada } from './mirada.ts';
import { conSitio, dondeEscribir, flujos, orientar, puntosAjenos } from './rutas.ts';
import type { Punto } from './rutas.ts';

export type Tocable = (id: string) => AtributosDePieza;

/** Lo ancho que es el hueco del tubo. */
const HUECO = 3.6;

interface PropsDeRelleno {
  readonly d: string;
  readonly aspecto: Aspecto;
  /** Qué parte del paso tarda en llenarse, si es lo que acaba de llegar. */
  readonly tramo?: readonly [number, number] | undefined;
}

/** Lo que lleva dentro un trozo de tubo. Lo nuevo tapa lo de antes según avanza. */
export function Relleno({ d, aspecto: { lleno, como }, tramo }: PropsDeRelleno) {
  const llega: Medidas | undefined =
    tramo === undefined ? undefined : { '--desde': tramo[0], '--dura': Math.max(0.001, tramo[1] - tramo[0]) };
  const ancho = lleno === null || lleno === 0 ? 0 : Math.max(1, HUECO * lleno);
  return (
    <g className="puertas__relleno" data-como={como} data-llega={tramo && ''} style={llega}>
      <path className="puertas__hueco" d={d} pathLength={1} />
      {(ancho > 0 || como === 'en-corto') && (
        <path
          className="puertas__dentro"
          d={d}
          pathLength={como === 'alimentado' ? 1 : undefined}
          strokeWidth={ancho || HUECO}
        />
      )}
    </g>
  );
}

/** La flecha de la corriente, en medio de un tramo. */
function Flecha({ puntos, haciaAtras }: { readonly puntos: readonly Punto[]; readonly haciaAtras: boolean }) {
  const lugar = Math.floor(puntos.length / 2);
  const [uno, otro] = [puntos[lugar - 1], puntos[lugar]];
  if (uno === undefined || otro === undefined) return null;
  const angulo = (Math.atan2(otro[1] - uno[1], otro[0] - uno[0]) * 180) / Math.PI + (haciaAtras ? 180 : 0);
  const [x, y] = [((uno[0] + otro[0]) / 2) * PISTA, ((uno[1] + otro[1]) / 2) * PISTA];
  return (
    <path
      className="puertas__flecha"
      d="M-3.4-4.2 4.6 0-3.4 4.2Z"
      transform={`translate(${x} ${y}) rotate(${angulo})`}
    />
  );
}

/** Solo el sentido: 1 si se aleja del origen, −1 si vuelve y 0 si no llega a notarse. */
function queSeVe(flujo: readonly number[]): readonly number[] {
  const mayor = Math.max(...flujo.map(Math.abs), 0);
  return flujo.map((cuanta) => (Math.abs(cuanta) <= mayor * 0.001 ? 0 : Math.sign(cuanta)));
}

interface PropsDeCorriente {
  readonly puntos: readonly Punto[];
  readonly ahora: number;
  readonly antes: number;
  readonly alFinal: number;
  /** Por un tubo sin llenar, los puntos van en tinta: en papel no se verían. */
  readonly vacio: boolean;
}

/** Lo que corre por un tramo. Lo de antes sigue hasta que cambia lo último, y entonces empieza lo nuevo. */
function Corriente({ puntos, ahora, antes, alFinal, vacio }: PropsDeCorriente) {
  const sentidos =
    antes === ahora
      ? [{ sentido: ahora, cuando: undefined }]
      : [
          { sentido: antes, cuando: 'antes' },
          { sentido: ahora, cuando: 'despues' },
        ];
  const cambia: Medidas = { '--desde': alFinal, '--dura': 0.1 };
  return sentidos
    .filter(({ sentido }) => sentido !== 0)
    .map(({ sentido, cuando }) => (
      <g key={cuando ?? 'siempre'} className="puertas__corriente" data-cuando={cuando} style={cambia}>
        <path
          className="puertas__corre"
          data-atras={sentido < 0 ? '' : undefined}
          data-vacio={vacio ? '' : undefined}
          d={trazo(puntos)}
        />
        {puntos.length > 3 && <Flecha puntos={puntos} haciaAtras={sentido < 0} />}
      </g>
    ));
}

interface PropsDeHilo {
  readonly mirada: Mirada;
  readonly ruta: string;
  readonly hilo: HiloEnTablero;
  /** El letrero de este hilo, si es una salida. */
  readonly letrero: Puerto | undefined;
  /** Por dónde van los cables de los demás hilos. */
  readonly ajenos: ReadonlySet<string>;
}

function Hilo({ mirada, ruta, hilo, letrero, ajenos }: PropsDeHilo) {
  const { nodo, ramales, tomas } = hilo;
  const lectura = mirada.estado.lecturas[nodo];
  const aspecto = aspectoDe(lectura);
  const cambio: Cambio | undefined = mirada.cambios.get(nodo);
  const tramos = orientar(
    ramales,
    origenDe(mirada, ruta, hilo),
    tomas.map(({ en }) => en),
  );
  const largo = Math.max(1, ...tramos.map(({ hasta }) => hasta));
  const [pasa, pasaba] = [mirada.pasa, mirada.pasaba].map((cuanta) =>
    queSeVe(flujos(tramos, loQueEntra(mirada, cuanta, ruta, hilo))),
  );
  const entero = ramales.map(({ puntos }) => trazo(puntos)).join('');
  const empalmes = tramos
    .map(({ puntos }) => puntos[0])
    .filter((punto) => punto !== undefined)
    .filter(
      (punto, lugar, todos) =>
        todos.filter((otro) => otro[0] === punto[0] && otro[1] === punto[1]).length > 1 &&
        todos.findIndex((otro) => otro[0] === punto[0] && otro[1] === punto[1]) === lugar &&
        !tomas.some(({ en }) => en[0] === punto[0] && en[1] === punto[1]),
    );
  const sueltas = ramales.length === 0 ? tomas : [];
  return (
    <>
      <path className="puertas__toque" d={entero} />
      <path
        className="puertas__toque"
        data-holgado
        d={conSitio(ramales, ajenos)
          .map((trozo) => trazo(trozo))
          .join('')}
      />
      {nodo !== VDD && nodo !== GND && <path className="puertas__halo" d={entero} />}
      <path className="puertas__realce" d={entero} />
      <path className="puertas__sombra" d={entero} />
      <path className="puertas__borde" data-como={aspecto.como} d={entero} />
      {cambio !== undefined && <Relleno d={entero} aspecto={cambio.antes} />}
      {cambio === undefined ? (
        <Relleno d={entero} aspecto={aspecto} />
      ) : (
        tramos.map(({ puntos, desde, hasta }) => {
          const [principio, final] = cambio.tramo;
          const en = (lejos: number): number => principio + ((final - principio) * lejos) / largo;
          return (
            <Relleno
              key={`${desde} ${trazo(puntos)}`}
              d={trazo(puntos)}
              aspecto={aspecto}
              tramo={[en(desde), en(hasta)]}
            />
          );
        })
      )}
      {empalmes.map(([x, y]) => (
        <circle key={`${x} ${y}`} className="puertas__empalme" cx={x * PISTA} cy={y * PISTA} r={3.4} />
      ))}
      {tramos.map(({ puntos }, lugar) => (
        <Corriente
          key={trazo(puntos)}
          puntos={puntos}
          ahora={pasa?.[lugar] ?? 0}
          antes={pasaba?.[lugar] ?? 0}
          alFinal={mirada.alFinal}
          vacio={(aspecto.lleno ?? 0) < 0.3}
        />
      ))}
      {sueltas.map(({ terminal, en: [x, y] }) => (
        <circle key={terminal} className="puertas__ojal" cx={x * PISTA} cy={y * PISTA} r={4} />
      ))}
      {letrero !== undefined && <Letrero mirada={mirada} nodo={nodo} puerto={letrero} />}
    </>
  );
}

/** Un texto que mide más que el letrero se estrecha hasta caber. */
const apretado = (texto: string): { readonly style: Medidas } => ({ style: { '--largo': texto.length } });

/** Lo que se lee en una salida: el bit y los voltios que hay de verdad. */
function Letrero({
  mirada,
  nodo,
  puerto,
}: {
  readonly mirada: Mirada;
  readonly nodo: Nodo;
  readonly puerto: Puerto;
}) {
  const lectura = mirada.estado.lecturas[nodo];
  const mv = lectura?.mv ?? null;
  const [x, y] = puerto.en;
  const como = lectura?.estado ?? 'al-aire';
  const pendiente = mirada.pendientes.has(nodo);
  // Mientras no se asiente, lo que importa saber es que ese valor es provisional.
  const debajo =
    como === 'en-corto'
      ? 'en corto'
      : mv === null
        ? como === 'al-aire'
          ? 'al aire'
          : 'por ver'
        : pendiente
          ? 'aún'
          : voltios(mv);
  const dx = { izquierda: -25, derecha: 25, arriba: 0, abajo: 0 }[puerto.lado];
  const dy = { izquierda: 0, derecha: 0, arriba: -29, abajo: 29 }[puerto.lado];
  return (
    <g
      className="puertas__letrero"
      data-como={como}
      data-pendiente={pendiente ? '' : undefined}
      transform={`translate(${x * PISTA + dx} ${y * PISTA + dy})`}
    >
      <rect x={-24} y={-28} width={48} height={56} rx={3} />
      <text className="puertas__nombre" y={-14.5} {...apretado(puerto.nombre)}>
        {puerto.nombre}
      </text>
      <text className="puertas__leido" y={2.5} data-valor>
        {cifra(bitEn(mirada, nodo))}
      </text>
      <text className="puertas__voltios" y={19.5} {...apretado(debajo)}>
        {debajo}
      </text>
    </g>
  );
}

interface Props {
  readonly mirada: Mirada;
  readonly ruta: string;
  readonly plano: Plano;
  readonly pieza: Tocable;
  /** En la mesa, las salidas llevan letrero; dentro de una caja basta con su nombre. */
  readonly conLetreros: boolean;
}

/** Lo que se le perdona a un cable en la revisión visual, y por qué. */
const ES_UN_CABLE = [
  'permite-tapado: se toca en todo su recorrido, y en el centro de su caja casi nunca hay cable',
  'permite-blanco-pequeno: el toque que cae al lado se va al cable más cercano',
  'permite-blancos-juntos: un cable llega hasta sus piezas, y las toca',
].join('; ');

export function Hilos({ mirada, ruta, plano, pieza, conLetreros }: Props) {
  const conCajas = plano.piezas.some(({ silueta }) => silueta !== null);
  const letreros = new Map(
    conLetreros ? plano.salidas.map((puerto) => [nodoEn(mirada, ruta, puerto.nombre), puerto]) : [],
  );
  const puertos = new Set(plano.entradas.map(({ nombre }) => nodoEn(mirada, ruta, nombre)));
  const hilos = hilosDe(mirada, ruta, plano);
  const deCadaUno = (hilo: HiloEnTablero) => (
    <Hilo
      key={hilo.nodo}
      mirada={mirada}
      ruta={ruta}
      hilo={hilo}
      letrero={letreros.get(hilo.nodo)}
      ajenos={puntosAjenos(plano.ramales, hilo.ramales[0]?.red ?? '')}
    />
  );
  return (
    <>
      {([VDD, GND] as const).map((nodo) => (
        <Carril key={nodo} plano={plano} nodo={nodo} pieza={pieza}>
          {hilos.filter((hilo) => hilo.nodo === nodo).map(deCadaUno)}
        </Carril>
      ))}
      {hilos
        .filter(({ nodo }) => nodo !== VDD && nodo !== GND)
        .map((hilo) => (
          <g key={hilo.nodo} className="puertas__hilo" data-auditoria={ES_UN_CABLE} {...pieza(hilo.nodo)}>
            {deCadaUno(hilo)}
          </g>
        ))}
      {conCajas &&
        hilos
          .filter(({ nodo }) => ![VDD, GND].includes(nodo) && !puertos.has(nodo) && !letreros.has(nodo))
          .map((hilo) => <Cartel key={hilo.nodo} mirada={mirada} hilo={hilo} plano={plano} />)}
    </>
  );
}

/** Lo que lleva un hilo entre dos cajas, escrito encima de todos los cables. */
function Cartel({
  mirada,
  hilo: { nodo, ramales },
  plano,
}: {
  readonly mirada: Mirada;
  readonly hilo: HiloEnTablero;
  readonly plano: Plano;
}) {
  const [primero] = ramales;
  const en = primero === undefined ? null : dondeEscribir(ramales, puntosAjenos(plano.ramales, primero.red));
  if (en === null) return null;
  return (
    <g
      className="puertas__cartel"
      transform={`translate(${en[0] * PISTA} ${en[1] * PISTA})`}
      data-como={mirada.estado.lecturas[nodo]?.estado ?? 'al-aire'}
      data-pendiente={mirada.pendientes.has(nodo) ? '' : undefined}
    >
      <circle className="puertas__etiqueta" r={8.5} />
      <text className="puertas__bit">{cifra(bitEn(mirada, nodo))}</text>
    </g>
  );
}

/** Un carril de la pila, con los cables que salen de él. */
function Carril({
  plano,
  nodo,
  pieza,
  children,
}: {
  readonly plano: Plano;
  readonly nodo: typeof VDD | typeof GND;
  readonly pieza: Tocable;
  readonly children: ReactNode;
}) {
  const { x0, x1, arriba, abajo } = plano.carriles;
  const y = (nodo === VDD ? arriba : abajo) * PISTA;
  return (
    <g
      className="puertas__carril puertas__hilo"
      data-lleno={nodo === VDD ? '' : undefined}
      data-auditoria={ES_UN_CABLE}
      {...pieza(nodo)}
    >
      <rect
        className="puertas__toque-de-carril"
        x={x0 * PISTA}
        y={y - 20}
        width={(x1 - x0) * PISTA}
        height={40}
      />
      <rect x={x0 * PISTA} y={y - 4.5} width={(x1 - x0) * PISTA} height={9} rx={2} />
      <text x={x0 * PISTA - 5} y={y}>
        {nodo === VDD ? '3,3 V' : '0 V'}
      </text>
      {children}
    </g>
  );
}
