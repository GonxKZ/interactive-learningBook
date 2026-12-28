/**
 * Una clasificadora de fichas. Cada número es una ficha con sus tres cifras en columna, y la que se mira va en negro, así que
 * entre todas hacen una banda. La ficha baja por el embudo de su cifra, el contador dice la casilla y de ahí sale un hilo a
 * la lista en la que se escribe. Cuando están todas, la banda se lee en orden.
 */
import { mesaDelRadix } from '#dominio/instrumentos/ins-radix-por-pasadas/instrumento.ts';
import { cifraDeAhora, elQueToca } from '#dominio/instrumentos/ins-radix-por-pasadas/motor.ts';
import type { Estado } from '#dominio/instrumentos/ins-radix-por-pasadas/motor.ts';
import { CIFRAS, comoQueda } from '#dominio/instrumentos/ins-radix-por-pasadas/palabras.ts';
import { deNumero } from '#dominio/instrumentos/ins-radix-por-pasadas/piezas.ts';
import {
  cifraDe,
  contar,
  conTresCifras,
  sumar,
} from '#dominio/instrumentos/ins-radix-por-pasadas/reparto.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '../../laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { bajan, salen, trazo } from './hilos.ts';
import type { Hilo } from './hilos.ts';

type Props = PropsDeVista<typeof mesaDelRadix>;

const si = (vale: boolean): '' | undefined => (vale ? '' : undefined);

// — Las fichas ——————————————————————————————————————————————————————————————————————————————————

/** Las tres cifras, de las centenas a las unidades. La que se mira va marcada. */
const Cifras = ({ numero, cifra }: { readonly numero: number; readonly cifra: number }) => (
  <>
    {Array.from(conTresCifras(numero)).map((letra, lugar) => (
      <b key={lugar} data-se-mira={si(2 - lugar === cifra)}>
        {letra}
      </b>
    ))}
  </>
);

/** La lista que se lee. De la ficha que ya se ha colocado queda la huella. */
function LaQueSeLee({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const cifra = cifraDeAhora(estado);
  const toca = elQueToca(estado);
  return (
    <div className="radix__lista" data-cual="lee">
      {estado.de.map((numero) =>
        estado.a.includes(numero) ? (
          <span key={numero} className="radix__huella">
            <Cifras numero={numero} cifra={-1} />
          </span>
        ) : (
          <span
            key={numero}
            className="radix__ficha"
            data-toca={si(numero === toca)}
            {...pieza(deNumero(numero))}
          >
            <Cifras numero={numero} cifra={estado.fase === 'fin' ? -1 : cifra} />
          </span>
        ),
      )}
    </div>
  );
}

/** Los trozos de la lista que tocan a cada montón con alguno: de qué cifra son, dónde empiezan y cuánto miden. */
function trozosDe(estado: Estado) {
  if (estado.fase !== 'colocar') return [];
  const cuantos = contar(estado.de, cifraDeAhora(estado));
  const empieza = sumar(cuantos);
  return cuantos.flatMap((mide, monton) =>
    mide === 0 ? [] : [{ monton, mide, desde: empieza[monton] ?? 0 }],
  );
}

function LaQueSeEscribe({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const cifra = cifraDeAhora(estado);
  return (
    <div className="radix__lista" data-cual="escribe">
      {estado.a.map((numero, casilla) =>
        numero === null ? (
          <span key={casilla} className="radix__hueco">
            {casilla}
          </span>
        ) : (
          <span key={casilla} className="radix__ficha" {...pieza(deNumero(numero))}>
            <Cifras numero={numero} cifra={cifra} />
          </span>
        ),
      )}
      {trozosDe(estado).map(({ monton, mide, desde }) => {
        const medidas: Medidas = { '--desde': desde, '--mide': mide };
        return (
          <small key={monton} className="radix__trozo" style={medidas}>
            {monton}
          </small>
        );
      })}
    </div>
  );
}

// — La máquina ——————————————————————————————————————————————————————————————————————————————————

/** Entre las fichas y los contadores, o entre los contadores y las casillas. */
const Hilos = ({ hilos }: { readonly hilos: readonly Hilo[] }) => (
  <div className="radix__hilos" data-varios={si(hilos.length > 1)}>
    <svg viewBox="0 0 1 1" preserveAspectRatio="none" aria-hidden="true">
      {hilos.map((hilo) => (
        <path key={hilo.de} d={trazo(hilo)} />
      ))}
    </svg>
    {hilos.map(({ de, a }) => {
      const suSitio: Medidas = { '--x': a };
      return <i key={de} style={suSitio} />;
    })}
  </div>
);

function Contadores({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { montones, fase } = estado;
  const toca = elQueToca(estado);
  const cual = toca === null ? null : cifraDe(toca, cifraDeAhora(estado));
  return (
    <div className="radix__contadores" {...pieza('montones')}>
      {montones.map((cuantos, monton) => (
        <span
          key={monton}
          data-toca={si(monton === cual)}
          data-vacio={si(cuantos === 0 && fase !== 'colocar')}
        >
          <i>{monton}</i>
          <b>{cuantos}</b>
        </span>
      ))}
    </div>
  );
}

const QUE_DICEN = {
  contar: 'Contadores a cero',
  sumar: 'En cada contador, cuántos hay',
  colocar: 'En cada contador, dónde va el siguiente',
  fin: 'Los contadores ya no hacen falta',
} as const;

/** Al acabar un reparto, cómo ha quedado la lista. Durante él, qué dicen los contadores. */
function Renglon({ estado }: Pick<Props, 'estado'>) {
  const queda = estado.fase === 'contar' || estado.fase === 'fin' ? comoQueda(estado) : null;
  return (
    <small data-se-ha-perdido={si(queda?.seHaPerdido === true)}>
      {queda?.dice ?? QUE_DICEN[estado.fase]}
    </small>
  );
}

const ORDINALES = ['Primer', 'Segundo', 'Tercer'] as const;

function Vista({ estado, paso, pieza }: Props) {
  const medidas: Medidas = { '--cuantos': estado.numeros.length };
  const acabado = estado.fase === 'fin';
  return (
    <Dibujo paso={paso} mira="[data-toca]">
      <div className="radix" style={medidas}>
        <p className="radix__titulo">
          <span {...pieza('cifra')}>
            {acabado ? 'Tres repartos, ' : `${ORDINALES[estado.reparto] ?? 'Otro'} reparto, por las `}
            <b data-valor>{acabado ? 'y ya está' : CIFRAS[cifraDeAhora(estado)]}</b>
          </span>
          <Renglon estado={estado} />
        </p>
        <div className="radix__letras" aria-hidden>
          <small>c</small>
          <small>d</small>
          <small>u</small>
        </div>
        <LaQueSeLee estado={estado} pieza={pieza} />
        <Hilos hilos={bajan(estado)} />
        <Contadores estado={estado} pieza={pieza} />
        <Hilos hilos={salen(estado)} />
        <LaQueSeEscribe estado={estado} pieza={pieza} />
      </div>
    </Dibujo>
  );
}

const viajes = ({ sucesos }: { readonly sucesos: Props['sucesos'] }): readonly Viaje[] =>
  sucesos.flatMap((suceso): readonly Viaje[] =>
    suceso.tipo === 'coloca'
      ? [
          {
            desde: 'montones',
            hacia: deNumero(suceso.numero),
            que: `casilla ${suceso.casilla}`,
            tramo: [0, 0.6],
          },
        ]
      : [],
  );

export default registrarVista(mesaDelRadix, { Vista, viajes });
