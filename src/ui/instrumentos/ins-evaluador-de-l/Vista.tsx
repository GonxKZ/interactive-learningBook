/**
 * La misma cuenta, tres veces. Con objetos es un árbol, y cada signo tiene a los lados sus dos direcciones, que se cambian por
 * lo que devuelven. En el array los mismos nodos están en fila, y de cada signo sale un solo hilo, el de su izquierda. Como
 * órdenes no queda ninguno: hay una tira de bytes y, encima de la orden que toca, la pila.
 *
 * Los nodos son los mismos en las tres, así que al cambiar de manera se ve cómo se aplana el árbol.
 */
import type { ReactNode } from 'react';
import {
  arbolDe,
  CUALES,
  diceEl,
  EL_QUE_CAMBIA,
  elQueLoTenia,
  enCifras,
  enElArbol,
  escrita,
  ladosDe,
  loQueCuestaCambiar,
  loQueLePasa,
  MANERAS,
  ocupa,
  POR,
  valoresDe,
} from '#dominio/instrumentos/ins-evaluador-de-l/cuentas.ts';
import type { Manera } from '#dominio/instrumentos/ins-evaluador-de-l/cuentas.ts';
import {
  ahora,
  elUltimo,
  haAcabado,
  loMas,
  loQueRecuerda,
  mesaDelEvaluador,
} from '#dominio/instrumentos/ins-evaluador-de-l/instrumento.ts';
import type { Estado } from '#dominio/instrumentos/ins-evaluador-de-l/instrumento.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import type { Marca, Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import './vista.css';

type Props = PropsDeVista<typeof mesaDelEvaluador>;
type Con<Claves extends keyof Props> = Pick<Props, Claves>;

/* — Dónde va cada cosa ————————————————————————————————————————————————————————— */

/** Lo que mide de ancho un signo en la tira de órdenes, de cien. Un número se queda con lo que sobra. */
const ORDEN_CORTA = 10.8;

interface Sitio {
  /** Su centro y su ancho, de cien. */
  readonly x: number;
  readonly ancho: number;
  /** Lo que baja, de cien. Solo cuenta en el árbol. */
  readonly y: number;
}
/** Dónde está cada nodo según cómo se guarde la cuenta. */
function sitiosDe(estado: Estado): readonly Sitio[] {
  const arbol = arbolDe(estado);
  const columna = 100 / arbol.length;
  if (estado.manera === 'objetos') {
    const lugares = enElArbol(arbol);
    const hondo = Math.max(...lugares.map(({ nivel }) => nivel));
    return lugares.map((lugar, sitio) => ({
      x: (lugar.columna + 0.5) * columna,
      ancho: ladosDe(arbol, sitio) === null ? columna : 3 * columna,
      y: (100 * lugar.nivel) / hondo,
    }));
  }
  if (estado.manera === 'array')
    return arbol.map((_, sitio) => ({ x: (sitio + 0.5) * columna, ancho: columna, y: 0 }));
  const signos = arbol.filter(({ clase }) => clase === 'signo').length;
  const numero = (100 - signos * ORDEN_CORTA) / (arbol.length - signos);
  let van = 0;
  return arbol.map(({ clase }) => {
    const ancho = clase === 'signo' ? ORDEN_CORTA : numero;
    van += ancho;
    return { x: van - ancho / 2, ancho, y: 100 };
  });
}
const enTantos = ({ x, ancho, y }: Sitio): Medidas => ({
  '--x': `${x}%`,
  '--ancho': `${ancho}%`,
  '--y': y / 100,
});

/* — Lo que se elige ————————————————————————————————————————————————————————————— */

const NOMBRE_DE_MANERA: Readonly<Record<Manera, string>> = {
  objetos: 'objetos',
  array: 'array',
  ordenes: 'órdenes',
};
/** Los bytes que llenan la barra entera: los que piden los objetos con la cuenta más larga. */
const LO_MAS = ocupa('objetos', arbolDe({ cual: 'repartida', cambiada: true })).bytes;

/** Sin espacios, para que quepa en un renglón. Partida, los paréntesis no se leerían. */
const seguida = (cuenta: string): string => cuenta.replaceAll(' ', '');

function LasCuentas({ estado, actuar }: Con<'estado' | 'actuar'>) {
  return (
    <div className="evaluador-cuentas" role="group" aria-label="La cuenta">
      {CUALES.map((cual) => (
        <button
          key={cual}
          type="button"
          aria-pressed={cual === estado.cual}
          disabled={actuar === null}
          onClick={() => actuar?.({ tipo: 'cuenta', cual })}
        >
          {seguida(escrita(arbolDe({ cual, cambiada: cual === estado.cual && estado.cambiada })))}
        </button>
      ))}
    </div>
  );
}

function LasManeras({ estado, pieza, actuar, medio }: Con<'estado' | 'pieza' | 'actuar' | 'medio'>) {
  return (
    <div className="evaluador-maneras" {...pieza('maneras')}>
      {MANERAS.map((manera) => {
        const { bytes } = ocupa(manera, arbolDe(estado));
        const elegida = manera === estado.manera;
        const largo: Medidas = { '--parte': `${(100 * bytes) / LO_MAS}%` };
        return (
          <div key={manera} data-elegida={elegida ? '' : undefined}>
            {medio === 'papel' ? (
              <span className="evaluador-rotulo">{NOMBRE_DE_MANERA[manera]}</span>
            ) : (
              <button
                type="button"
                aria-pressed={elegida}
                disabled={actuar === null}
                onClick={() => actuar?.({ tipo: 'manera', manera })}
              >
                {NOMBRE_DE_MANERA[manera]}
              </button>
            )}
            <span className="evaluador-bytes" style={largo} {...pieza(`manera/${manera}`)}>
              <b data-valor>{`${bytes} bytes`}</b>
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* — Los nodos ———————————————————————————————————————————————————————————————— */

function marcaDe(estado: Estado, sitio: number): Marca | undefined {
  const { hechos, pendientes } = ahora(estado);
  if (elUltimo(estado)?.sitio === sitio) return 'activa';
  if (estado.dados === 0 && loQueLePasa(estado.manera, estado, sitio) === 'nuevo') return 'usada';
  if (estado.manera === 'objetos' && pendientes.includes(sitio)) return 'usada';
  return hechos.includes(sitio) ? 'apagada' : undefined;
}

/** Lo que un signo del árbol tiene a cada lado: una dirección, o lo que ya ha devuelto. */
function losDosLados(estado: Estado, sitio: number): readonly [ReactNode, ReactNode] {
  const arbol = arbolDe(estado);
  const { hechos, pendientes } = ahora(estado);
  const lados = ladosDe(arbol, sitio);
  const enMarcha = pendientes.includes(sitio) || elUltimo(estado)?.sitio === sitio;
  const lado = (cual: number | undefined): ReactNode =>
    cual !== undefined && enMarcha && hechos.includes(cual) ? (
      <i>{enCifras(valoresDe(arbol)[cual] ?? NaN)}</i>
    ) : (
      <i data-direccion="" />
    );
  return [lado(lados?.[0]), lado(lados?.[1])];
}

function UnNodo({
  estado,
  sitio,
  donde,
  pieza,
}: { readonly sitio: number; readonly donde: Sitio } & Con<'estado' | 'pieza'>) {
  const { manera, dados } = estado;
  const nodo = arbolDe(estado)[sitio];
  if (nodo === undefined) return null;
  const marca = marcaDe(estado, sitio);
  const esSigno = nodo.clase === 'signo';
  const [a, b] = esSigno && manera === 'objetos' ? losDosLados(estado, sitio) : [null, null];
  const corrido = dados === 0 && loQueLePasa(manera, estado, sitio) === 'corrido';
  return (
    <span
      className="formas-caja evaluador-nodo"
      style={enTantos(donde)}
      data-clase={nodo.clase}
      data-marca={marca}
      data-actual={marca === 'activa' ? '' : undefined}
      data-corrido={corrido ? '' : undefined}
      {...pieza(`nodo-${sitio}`)}
    >
      {a}
      {manera === 'ordenes' && !esSigno && <small>n</small>}
      <b>{diceEl(nodo)}</b>
      {manera === 'array' && esSigno && <small>←{nodo.izquierda}</small>}
      {b}
    </span>
  );
}

/* — Los hilos ————————————————————————————————————————————————————————————————— */

/** En el árbol, los dos lados de cada signo. Va más grueso el de la llamada que se está esperando. */
function Ramas({
  estado,
  sitios,
  relacion,
}: { readonly sitios: readonly Sitio[] } & Con<'estado' | 'relacion'>) {
  const arbol = arbolDe(estado);
  const { hechos, pendientes } = ahora(estado);
  const columna = 100 / arbol.length;
  const cambiado = estado.cambiada && estado.dados === 0 ? elQueLoTenia(estado) : -1;
  return (
    <svg className="evaluador-ramas" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      {arbol.flatMap((_, sitio) =>
        (ladosDe(arbol, sitio) ?? []).map((hijo, i) => {
          const [padre, suyo] = [sitios[sitio], sitios[hijo]];
          if (padre === undefined || suyo === undefined) return null;
          const espera = pendientes.includes(sitio) && pendientes.includes(hijo) && !hechos.includes(hijo);
          return (
            <path
              key={`${sitio} ${hijo}`}
              d={`M${padre.x + (i === 0 ? -columna : columna)} ${padre.y}L${suyo.x} ${suyo.y}`}
              data-activa={espera || (sitio === cambiado && hijo === EL_QUE_CAMBIA + 2) ? '' : undefined}
              {...relacion(`nodo-${sitio}`, `nodo-${hijo}`)}
            />
          );
        }),
      )}
    </svg>
  );
}

/** En el array, un hilo por signo, el de su izquierda. Cuanto más lejos está, más alto va. */
function Arcos({
  estado,
  sitios,
  relacion,
}: { readonly sitios: readonly Sitio[] } & Con<'estado' | 'relacion'>) {
  const arbol = arbolDe(estado);
  const ultimo = elUltimo(estado)?.sitio;
  const arcos = arbol.flatMap((_, sitio) => {
    const izquierda = ladosDe(arbol, sitio)?.[0];
    const sale = sitios[sitio];
    const llega = izquierda === undefined ? undefined : sitios[izquierda];
    return izquierda === undefined || sale === undefined || llega === undefined
      ? []
      : [{ sitio, izquierda, sale, llega, encendida: sitio === ultimo ? '' : undefined }];
  });
  return (
    <>
      <svg className="evaluador-arcos" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {arcos.map(({ sitio, izquierda, sale, llega, encendida }) => {
          const alto = 100 - 16 * (sitio - izquierda);
          return (
            <path
              key={sitio}
              d={`M${sale.x} 100C${sale.x} ${alto} ${llega.x} ${alto} ${llega.x} 100`}
              data-activa={encendida}
              {...relacion(`nodo-${sitio}`, `nodo-${izquierda}`)}
            />
          );
        })}
      </svg>
      {arcos.map(({ sitio, llega, encendida }) => (
        <i key={sitio} className="evaluador-punta" style={enTantos(llega)} data-activa={encendida} />
      ))}
    </>
  );
}

/* — Lo que hay que recordar ——————————————————————————————————————————————————————— */

/** El otro array: un sitio debajo de cada nodo, con su número. */
function LosResultados({ estado, sitios }: { readonly sitios: readonly Sitio[] } & Con<'estado'>) {
  const arbol = arbolDe(estado);
  const valores = valoresDe(arbol);
  const { hechos } = ahora(estado);
  const ultimo = elUltimo(estado)?.sitio;
  const leidos: readonly number[] = ultimo === undefined ? [] : (ladosDe(arbol, ultimo) ?? []);
  const marca = (sitio: number): Marca | undefined => {
    if (sitio === ultimo) return 'activa';
    if (leidos.includes(sitio)) return 'usada';
    return hechos.includes(sitio) ? undefined : 'vacia';
  };
  return sitios.map((donde, sitio) => (
    <span key={sitio} className="evaluador-apunte" style={enTantos(donde)}>
      <small>{sitio}</small>
      <b className="formas-caja" data-marca={marca(sitio)}>
        {hechos.includes(sitio) ? enCifras(valores[sitio] ?? NaN) : ''}
      </b>
    </span>
  ));
}

/** La pila, encima de la orden que se acaba de hacer. Con el borde partido, hasta dónde ha llegado. */
function LaPila({ estado, sitios }: { readonly sitios: readonly Sitio[] } & Con<'estado'>) {
  const valores = valoresDe(arbolDe(estado));
  const { pendientes } = ahora(estado);
  const ultimo = elUltimo(estado)?.sitio;
  const donde = sitios[ultimo ?? 0];
  if (donde === undefined) return null;
  const libres = Math.max(1, loMas(estado)) - pendientes.length;
  return (
    <div
      className="evaluador-pila"
      style={enTantos(donde)}
      data-letrero={donde.x < 50 ? 'derecha' : 'izquierda'}
    >
      {pendientes.map((sitio) => (
        <b key={sitio} className="formas-caja" data-marca={sitio === ultimo ? 'activa' : undefined}>
          {enCifras(valores[sitio] ?? NaN)}
        </b>
      ))}
      {Array.from({ length: libres }, (_, i) => (
        <b key={`libre-${i}`} className="formas-caja" data-marca="vacia" />
      ))}
      <small>pila</small>
    </div>
  );
}

function LaCuenta({ estado, pieza, relacion }: Con<'estado' | 'pieza' | 'relacion'>) {
  const { manera } = estado;
  const sitios = sitiosDe(estado);
  return (
    <div className="evaluador-dibujo" data-manera={manera} {...pieza('cuenta')}>
      {manera === 'objetos' && <Ramas estado={estado} sitios={sitios} relacion={relacion} />}
      {manera === 'array' && <Arcos estado={estado} sitios={sitios} relacion={relacion} />}
      {sitios.map((donde, sitio) => (
        <UnNodo key={sitio} estado={estado} sitio={sitio} donde={donde} pieza={pieza} />
      ))}
      {manera === 'array' && <LosResultados estado={estado} sitios={sitios} />}
      {manera === 'ordenes' && <LaPila estado={estado} sitios={sitios} />}
    </div>
  );
}

/* — Lo que sale y lo que se cambia ————————————————————————————————————————————————— */

function loQueSeMueve({ manera, cual }: Estado): string {
  const { nodos, sitios, bytes } = loQueCuestaCambiar(cual);
  return {
    objetos: 'Ha bastado con cambiar una dirección',
    array: `Se corren ${nodos} nodos y se corrigen ${sitios} sitios`,
    ordenes: `Se corren ${bytes} bytes`,
  }[manera];
}

function LoQueSale({ estado, pieza, actuar, medio }: Con<'estado' | 'pieza' | 'actuar' | 'medio'>) {
  const arbol = arbolDe(estado);
  const segundo = arbol[EL_QUE_CAMBIA];
  const dice = segundo === undefined ? '' : diceEl(segundo);
  return (
    <div className="evaluador-final">
      <p {...pieza('espera')}>
        <b data-valor>{loQueRecuerda(estado)}</b>
        <small>{`Como mucho, ${loMas(estado)} a la vez`}</small>
      </p>
      <p {...pieza('resultado')}>
        <small>vale</small>
        <b data-valor>{haAcabado(estado) ? enCifras(valoresDe(arbol).at(-1) ?? NaN) : '?'}</b>
      </p>
      {medio === 'pantalla' && (
        <button
          type="button"
          aria-pressed={estado.cambiada}
          disabled={actuar === null}
          onClick={() => actuar?.({ tipo: 'cambia' })}
        >
          {`cambia el ${dice} por ${dice} * ${POR}`}
        </button>
      )}
      {(medio === 'pantalla' || estado.cambiada) && (
        <p className="evaluador-cambio">
          {estado.cambiada ? loQueSeMueve(estado) : 'y mira qué hay que mover'}
        </p>
      )}
    </div>
  );
}

const Vista = ({ estado, paso, pieza, relacion, actuar, medio }: Props) => (
  <Dibujo paso={paso}>
    {medio === 'papel' ? (
      <p className="evaluador-escrita">
        <code>{escrita(arbolDe(estado))}</code>
      </p>
    ) : (
      <LasCuentas estado={estado} actuar={actuar} />
    )}
    <LasManeras estado={estado} pieza={pieza} actuar={actuar} medio={medio} />
    <div className="evaluador-ancho banco__desliza">
      <LaCuenta estado={estado} pieza={pieza} relacion={relacion} />
    </div>
    <LoQueSale estado={estado} pieza={pieza} actuar={actuar} medio={medio} />
  </Dibujo>
);

export default registrarVista(mesaDelEvaluador, { Vista });
