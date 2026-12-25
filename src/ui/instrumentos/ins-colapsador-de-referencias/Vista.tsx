/**
 * Las paradas de una maleta, de arriba abajo: lo que se pasa, `T`, el parámetro, lo que se entrega y la maleta que sale.
 *
 * Cada `&` es un ladrillo. Los que trae `T` van teñidos, aquí y en todos los sitios donde se pone `T`. Al juntar dos
 * pilas pasa un cordel a la altura de la más baja, y lo que sobresale se quita.
 */
import type { ReactNode } from 'react';
import type { Estado, Fase } from '#dominio/instrumentos/ins-colapsador-de-referencias/estado.ts';
import { mesaDelColapsador } from '#dominio/instrumentos/ins-colapsador-de-referencias/instrumento.ts';
import {
  escribir,
  LO_QUE_SE_PASA,
  MOLDES,
} from '#dominio/instrumentos/ins-colapsador-de-referencias/reglas.ts';
import type { Tipo } from '#dominio/instrumentos/ins-colapsador-de-referencias/reglas.ts';
import { LO_QUE_SE_ENTREGA, sinJuntar } from '#dominio/instrumentos/ins-colapsador-de-referencias/textos.ts';
import {
  hecha,
  noCompila,
  ultima,
  vacia,
  viajeDe,
} from '#dominio/instrumentos/ins-colapsador-de-referencias/viaje.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista } from '../../laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import { ajustes } from './ajustes.ts';
import { enElParametro, enLaEntrega } from './ladrillos.ts';
import type { Ladrillos } from './ladrillos.ts';
import { viajes } from './viajes.ts';

type Props = PropsDeVista<typeof mesaDelColapsador>;

// — Las piezas del dibujo ————————————————————————————————————————————————————————————————————————

const Maleta = ({ como }: { readonly como: 'llena' | 'vacia' | 'por-hacer' }) => (
  <svg className="colapso__maleta" data-como={como} viewBox="0 0 40 30" aria-hidden>
    <path d="M14 9V5.5Q14 3 16.5 3h7Q26 3 26 5.5V9" />
    <rect x="2" y="9" width="36" height="19" rx="3" />
    {como === 'llena' && <path d="M11 9V28M29 9V28" />}
  </svg>
);

/** Un código en el que `T`, si está, lleva el tinte de lo que trae. */
function ConT({ codigo }: { readonly codigo: string }) {
  const [antes = '', despues] = codigo.split('T');
  return (
    <code>
      {antes}
      {despues !== undefined && <b data-de-t>T</b>}
      {despues}
    </code>
  );
}

/** Una pila. Lo que queda por encima del cordel se quita. */
function Pila({
  cuantos,
  quedan,
  deT = false,
}: {
  readonly cuantos: Tipo['ref'];
  readonly quedan: Tipo['ref'] | null;
  readonly deT?: boolean;
}) {
  return (
    <span className="colapso__pila" data-de-t={deT ? '' : undefined}>
      {Array.from({ length: cuantos }, (_, i) => (
        <i key={i} data-sobra={quedan !== null && i >= quedan ? '' : undefined}>
          &amp;
        </i>
      ))}
    </span>
  );
}

function Muro({ muro: { base, deT, delMolde, quedan } }: { readonly muro: Ladrillos }) {
  const altura: Medidas = { '--quedan': quedan ?? 0 };
  return (
    <span className="colapso__muro">
      <ConT codigo={base} />
      {deT > 0 && <Pila cuantos={deT} quedan={quedan} deT />}
      {delMolde > 0 && <Pila cuantos={delMolde} quedan={quedan} />}
      {deT > 0 && quedan !== null && <span className="colapso__cordel" style={altura} />}
    </span>
  );
}

/** Lo que se sabe de una parada. Ocupa su sitio aunque todavía no se sepa, y así nada se mueve al saberse. */
const Dice = ({
  seSabe,
  mal = false,
  children,
}: {
  readonly seSabe: boolean;
  readonly mal?: boolean;
  readonly children: ReactNode;
}) => (
  <span className="colapso__dice" data-callado={seSabe ? undefined : ''} data-mal={mal ? '' : undefined}>
    {children}
  </span>
);

/** Cómo va una parada: si se ha llegado a ella y si es la de ahora. */
function alPasar(estado: Estado, ...fases: readonly Fase[]) {
  const ahora = ultima(estado);
  return {
    className: 'colapso__parada',
    'data-llegada': fases.some((fase) => hecha(estado, fase)) ? '' : undefined,
    'data-ahora': ahora !== null && fases.includes(ahora) ? '' : undefined,
  } as const;
}

// — Las paradas ——————————————————————————————————————————————————————————————————————————————————

function LoQueSePasa({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { codigo, esVariable } = LO_QUE_SE_PASA[estado.argumento];
  const sinNada = vacia(estado);
  return (
    <>
      <div className="colapso__equipaje" {...pieza('maleta')}>
        <Maleta como={sinNada ? 'vacia' : 'llena'} />
        <small data-valor>{sinNada ? 'vacía' : 'llena'}</small>
      </div>
      <div {...alPasar(estado, 'mirar')} {...pieza('argumento')}>
        <code className="colapso__codigo">mostrador({codigo})</code>
        <Dice seSabe={hecha(estado, 'mirar')}>es un {esVariable ? 'lvalue' : 'rvalue'}</Dice>
      </div>
    </>
  );
}

function LoQueValeT({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { t } = viajeDe(estado);
  const seSabe = hecha(estado, 'deducir');
  return (
    <div {...alPasar(estado, 'deducir')} {...pieza('t')}>
      <span className="colapso__muro">
        <ConT codigo="T" /> =
        <code className="colapso__valor" data-de-t={seSabe ? '' : undefined} data-valor>
          {seSabe ? (t.constante ? 'Maleta const' : 'Maleta') : '?'}
        </code>
        {seSabe && t.ref > 0 && <Pila cuantos={t.ref} quedan={null} deT />}
      </span>
    </div>
  );
}

function Parametro({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const { argumento, parametro } = estado;
  const { t, parametro: tipo, entra } = viajeDe(estado);
  const muro = enElParametro(estado);
  const ligado = hecha(estado, 'ligar');
  const aQuien =
    argumento === 'temporal' ? 'al temporal' : `a ${argumento === 'movida' ? 'azul' : argumento}`;
  return (
    <div {...alPasar(estado, 'poner', 'juntar', 'ligar')} {...pieza('parametro')}>
      <small className="colapso__rotulo">
        el parámetro, <ConT codigo={parametro} />
      </small>
      <Muro muro={muro} />
      <Dice seSabe={hecha(estado, 'poner')} mal={ligado && !entra}>
        <code data-valor>{muro.quedan === null ? sinJuntar(t, MOLDES[parametro]) : escribir(tipo)}</code>
        <span data-callado={ligado ? undefined : ''}>
          {entra ? (tipo.ref === 0 ? ', otra maleta' : `, ligado ${aQuien}`) : ', no compila'}
        </span>
      </Dice>
    </div>
  );
}

function Entrega({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  if (estado.entrega === null) return null;
  const { t, entregada } = viajeDe(estado);
  const muro = enLaEntrega(estado);
  const falla = noCompila(estado) === 'entregar';
  const aMedias = muro !== null && muro.quedan === null;
  const tipo = muro === null || entregada === null ? 'maleta' : escribir(entregada.tipo);
  return (
    <div {...alPasar(estado, 'entregar', 'juntar-la-entrega')} {...pieza('entrega')}>
      <small className="colapso__rotulo">
        <ConT codigo={LO_QUE_SE_ENTREGA[estado.entrega]} />
      </small>
      {muro === null ? <span className="colapso__muro" /> : <Muro muro={muro} />}
      <Dice seSabe={hecha(estado, 'entregar')} mal={falla}>
        <code data-valor>{falla ? 'no compila' : aMedias ? sinJuntar(t, MOLDES['T&&']) : tipo}</code>
        {!falla && (
          <span data-callado={aMedias ? '' : undefined}>
            , un {entregada?.esVariable === true ? 'lvalue' : 'rvalue'}
          </span>
        )}
      </Dice>
    </div>
  );
}

function Facturar({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  if (estado.entrega === null) return null;
  const lista = hecha(estado, 'facturar');
  return (
    <div {...alPasar(estado, 'facturar')} {...pieza('facturar')} data-llega="">
      <Maleta como={lista ? 'llena' : 'por-hacer'} />
      <code className="colapso__codigo">facturar</code>
      <Dice seSabe={lista}>
        <span data-valor>
          {viajeDe(estado).facturar === 'mueve' ? 'se lleva lo de dentro' : 'hace una copia'}
        </span>
      </Dice>
    </div>
  );
}

function Vista({ estado, pieza, paso }: Props) {
  return (
    <Dibujo paso={paso} mira="[data-ahora]">
      <div className="colapso">
        <LoQueSePasa estado={estado} pieza={pieza} />
        <LoQueValeT estado={estado} pieza={pieza} />
        <Parametro estado={estado} pieza={pieza} />
        <Entrega estado={estado} pieza={pieza} />
        <Facturar estado={estado} pieza={pieza} />
      </div>
    </Dibujo>
  );
}

export default registrarVista(mesaDelColapsador, {
  Vista,
  viajes,
  ajustes,
  ajustables: ['elige-tu'],
});
