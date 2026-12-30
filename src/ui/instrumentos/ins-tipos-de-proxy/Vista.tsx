/**
 * Arriba, tres figuras: quien llama, el proxy y lo que hay detrás. Debajo, una línea por llamada. La flecha de ida se para en
 * el proxy, si contesta él, o llega hasta el de verdad. La de vuelta va a trazos, y si la respuesta se pierde se corta por el
 * camino. Entonces el proxy llama otra vez, y esa flecha sale de él.
 */
import type { ReactNode } from 'react';
import { DETRAS, elMundo, mesaDeLosProxies } from '#dominio/instrumentos/ins-tipos-de-proxy/instrumento.ts';
import type { Detras } from '#dominio/instrumentos/ins-tipos-de-proxy/instrumento.ts';
import type { Llamada } from '#dominio/instrumentos/ins-tipos-de-proxy/llamada.ts';
import {
  EL_DE_VERDAD,
  EL_PROXY,
  hayProxy,
  idDeHilo,
  idDeLlamada,
  losTres,
  queHace,
  QUIEN_LLAMA,
} from '#dominio/instrumentos/ins-tipos-de-proxy/piezas.ts';
import type { Mochila } from '#dominio/instrumentos/ins-tipos-de-proxy/mochila.ts';
import type { Mundo } from '#dominio/instrumentos/ins-tipos-de-proxy/partida.ts';
import { EL_QUE_REPITE } from '#dominio/instrumentos/ins-tipos-de-proxy/tienda.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { Cosa, DE_LA_MOCHILA, DE_LA_TIENDA, DE_LOS_RETRATOS } from './Figuras.tsx';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDeLosProxies>;
type Con = Pick<Props, 'estado' | 'pieza'>;

/* — Las tres figuras ———————————————————————————————————————————————————————————————— */

type Sitio = 'quien' | 'proxy' | 'deVerdad';
const PIEZA = { quien: QUIEN_LLAMA, proxy: EL_PROXY, deVerdad: EL_DE_VERDAD } as const;

/** El número de un hilo, del mismo color aquí, en el candado y en sus llamadas. */
const Numero = ({ hilo }: { readonly hilo: number }) => (
  <b className="proxy__numero" data-hilo={hilo}>
    {hilo + 1}
  </b>
);

/** Cada hilo, con lo que quiere meter mientras lo lleve él. */
const Hilos = ({ mundo, pieza }: Pick<Props, 'pieza'> & { readonly mundo: Mochila }) => (
  <>
    {mundo.hilos.map((hilo, cual) => (
      <div key={hilo.cosa} className="proxy__hilo" {...pieza(idDeHilo(cual))}>
        <p>
          <Numero hilo={cual} />
          {!mundo.cosas.includes(hilo.cosa) && <Cosa cual={hilo.cosa} />}
        </p>
        <span data-valor>{queHace(mundo, hilo)}</span>
      </div>
    ))}
  </>
);

function dibujar(mundo: Mundo, columna: Sitio, pieza: Props['pieza']): ReactNode {
  switch (mundo.clase) {
    case 'retratos': {
      const Figura = DE_LOS_RETRATOS[columna];
      return <Figura {...mundo} />;
    }
    case 'mochila': {
      if (columna === 'quien') return <Hilos mundo={mundo} pieza={pieza} />;
      const Figura = DE_LA_MOCHILA[columna];
      return <Figura {...mundo} />;
    }
    case 'tienda': {
      const Figura = DE_LA_TIENDA[columna];
      return <Figura {...mundo} />;
    }
  }
}

function Columna({ estado, pieza, columna }: Con & { readonly columna: Sitio }) {
  const { mundo } = estado;
  const { nombre, valor } = losTres(estado)[columna];
  const sonHilos = mundo.clase === 'mochila' && columna === 'quien';
  return (
    <div className="proxy__figura" data-hilos={sonHilos ? '' : undefined} {...pieza(PIEZA[columna])}>
      <p>{nombre}</p>
      {dibujar(mundo, columna, pieza)}
      {!sonHilos && (
        <p className="proxy__valor">
          <span data-valor>{valor}</span>
        </p>
      )}
    </div>
  );
}

const Figuras = ({ estado, pieza }: Con) => (
  <div className="proxy__figuras">
    <Columna estado={estado} pieza={pieza} columna="quien" />
    {hayProxy(estado) ? (
      <Columna estado={estado} pieza={pieza} columna="proxy" />
    ) : (
      <div className="proxy__figura" data-falta="">
        <p>Sin proxy</p>
      </div>
    )}
    <Columna estado={estado} pieza={pieza} columna="deVerdad" />
  </div>
);

/* — Las llamadas ———————————————————————————————————————————————————————————————————— */

/** Las que se ven a la vez. Si hay más, son las últimas. */
const CABEN = 6;

const Flechas = ({ llega, como }: Pick<Llamada, 'llega' | 'como'>) => (
  <span className="proxy__flechas" data-llega={llega} aria-hidden>
    <i className="proxy__ida" />
    {como !== 'a-medias' && <i className="proxy__vuelta" data-como={como} />}
    {como === 'se-pierde' && (
      <svg className="proxy__aspa" viewBox="0 0 10 10" focusable="false">
        <path d="M1.5 1.5l7 7M8.5 1.5l-7 7" />
      </svg>
    )}
  </span>
);

function Llamadas({ estado, pieza }: Con) {
  const { mundo, llamadas } = estado;
  const antes = Math.max(0, llamadas.length - CABEN);
  return (
    <div className="proxy__llamadas" data-sin-proxy={hayProxy(estado) ? undefined : ''}>
      {Array.from({ length: CABEN }, (_, i) => {
        const llamada = llamadas[antes + i];
        if (llamada === undefined)
          return (
            <div key={`hueco-${i}`} data-hueco="" aria-hidden>
              <span className="proxy__flechas" />
            </div>
          );
        const { quien, llama, llega, dice, como } = llamada;
        const hilo = mundo.clase === 'mochila' ? Number(quien.at(-1)) - 1 : null;
        const seRepite = quien === EL_QUE_REPITE;
        return (
          <div
            key={antes + i}
            data-llega={llega}
            data-se-repite={seRepite ? '' : undefined}
            {...pieza(idDeLlamada(antes + i))}
          >
            <p>
              {hilo !== null && <Numero hilo={hilo} />}
              {seRepite ? <b>otra vez</b> : <code>{llama}</code>}
              <span>{dice}</span>
            </p>
            <Flechas llega={llega} como={como} />
          </div>
        );
      })}
    </div>
  );
}

const Vista = ({ estado, paso, pieza }: Props) => (
  <Dibujo paso={paso}>
    <div className="proxy">
      <Figuras estado={estado} pieza={pieza} />
      <Llamadas estado={estado} pieza={pieza} />
    </div>
  </Dibujo>
);

/* — Antes de empezar —————————————————————————————————————————————————————————— */

const ROTULOS: Readonly<Record<Detras, string>> = {
  compra: 'Una tienda lejana donde se compra',
  catalogo: 'Una tienda lejana y sus precios',
  mochila: 'Una mochila con cerrojo',
  retratos: 'Cien retratos',
};
const loDeDetras = ({ mundo }: { readonly mundo: Mundo }): Detras =>
  mundo.clase === 'tienda' ? mundo.que : mundo.clase;
function estaArreglado({ mundo }: { readonly mundo: Mundo }): boolean {
  switch (mundo.clase) {
    case 'retratos':
      return mundo.conProxy;
    case 'mochila':
      return mundo.deUnaVez;
    case 'tienda':
      return mundo.pensadaParaEsto;
  }
}

export default registrarVista(mesaDeLosProxies, {
  Vista,
  viajes,
  ajustes: [
    {
      clase: 'elegir',
      id: 'detras',
      rotulo: 'Lo que hay detrás',
      opciones: DETRAS.map((valor) => ({ valor, rotulo: ROTULOS[valor] })),
      leer: loDeDetras,
      poner: (configuracion, valor) => {
        const detras = DETRAS.find((uno) => uno === valor);
        return detras === undefined
          ? configuracion
          : { mundo: elMundo(detras, estaArreglado(configuracion)) };
      },
    },
    {
      clase: 'activar',
      id: 'arreglado',
      rotulo: 'Con lo que lo arregla',
      leer: estaArreglado,
      poner: (configuracion, arreglado) => ({ mundo: elMundo(loDeDetras(configuracion), arreglado) }),
    },
  ],
});
