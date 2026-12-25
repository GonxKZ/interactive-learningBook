/**
 * Una clasificadora de fichas. Arriba está la lista que se lee, con la cifra que se mira en negro. En medio, un contador por
 * montón, que primero cuenta fichas y después dice en qué casilla va la siguiente. Abajo, la lista en la que se escribe, con
 * el trozo de cada montón marcado.
 */
import { mesaDelRadix } from '#dominio/instrumentos/ins-radix-por-pasadas/instrumento.ts';
import { cifraDeAhora, elQueToca } from '#dominio/instrumentos/ins-radix-por-pasadas/motor.ts';
import type { Estado } from '#dominio/instrumentos/ins-radix-por-pasadas/motor.ts';
import { CIFRAS } from '#dominio/instrumentos/ins-radix-por-pasadas/palabras.ts';
import { deNumero } from '#dominio/instrumentos/ins-radix-por-pasadas/piezas.ts';
import {
  cifraDe,
  contar,
  conTresCifras,
  sumar,
} from '#dominio/instrumentos/ins-radix-por-pasadas/reparto.ts';
import type { Cifra } from '#dominio/instrumentos/ins-radix-por-pasadas/reparto.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '../../laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';

type Props = PropsDeVista<typeof mesaDelRadix>;

const si = (vale: boolean): '' | undefined => (vale ? '' : undefined);

/** Un número con sus tres cifras. La que se mira va marcada. */
const Cifras = ({ numero, cifra }: { readonly numero: number; readonly cifra: Cifra }) => (
  <>
    {Array.from(conTresCifras(numero)).map((letra, lugar) => (
      <b key={lugar} data-se-mira={si(2 - lugar === cifra)}>
        {letra}
      </b>
    ))}
  </>
);

/** La lista que se lee. De lo que ya se ha colocado queda la huella. */
function LaQueSeLee({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const cifra = cifraDeAhora(estado);
  const toca = elQueToca(estado);
  return (
    <div className="radix__lista" data-cual="lee">
      {estado.de.map((numero, casilla) =>
        estado.a.includes(numero) ? (
          <span key={casilla} className="radix__huella">
            {conTresCifras(numero)}
          </span>
        ) : (
          <span
            key={casilla}
            className="radix__numero"
            data-toca={si(numero === toca)}
            {...pieza(deNumero(numero))}
          >
            <Cifras numero={numero} cifra={cifra} />
          </span>
        ),
      )}
    </div>
  );
}

const QUE_DICEN = {
  contar: 'contadores a cero',
  sumar: 'cuántos hay de cada',
  colocar: 'dónde va el siguiente',
  fin: 'ya no hacen falta',
} as const;

function Montones({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { montones, fase } = estado;
  const toca = elQueToca(estado);
  const cual = toca === null ? null : cifraDe(toca, cifraDeAhora(estado));
  return (
    <div className="radix__montones" data-fase={fase} {...pieza('montones')}>
      <small>{QUE_DICEN[fase]}</small>
      <div>
        {montones.map((cuantos, monton) => (
          <span
            key={monton}
            data-toca={si(monton === cual)}
            data-vacio={si(cuantos === 0 && fase === 'sumar')}
          >
            <i>{monton}</i>
            <b>{cuantos}</b>
          </span>
        ))}
      </div>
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
  const ultimo = estado.a.findIndex((numero) => numero !== null && estado.colocados > 0);
  return (
    <div className="radix__lista" data-cual="escribe" data-empezada={si(ultimo !== -1)}>
      {estado.a.map((numero, casilla) =>
        numero === null ? (
          <span key={casilla} className="radix__hueco">
            {casilla}
          </span>
        ) : (
          <span key={casilla} className="radix__numero" {...pieza(deNumero(numero))}>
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
        </p>
        <LaQueSeLee estado={estado} pieza={pieza} />
        <Montones estado={estado} pieza={pieza} />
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
