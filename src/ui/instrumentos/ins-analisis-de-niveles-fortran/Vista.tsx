/**
 * Arriba, la fórmula, con una caja por cada paréntesis que le pone el traductor al leerla. Abajo, una hoja con un renglón
 * por caja. Los que solo copian a otro se tachan, y los que quedan, leídos de abajo arriba, son las cuentas que hay que
 * hacer.
 */
import { Fragment } from 'react';
import { mesaDelAnalisisDeNiveles } from '#dominio/instrumentos/ins-analisis-de-niveles-fortran/instrumento.ts';
import { LARGO } from '#dominio/instrumentos/ins-analisis-de-niveles-fortran/motor.ts';
import type { Estado } from '#dominio/instrumentos/ins-analisis-de-niveles-fortran/motor.ts';
import {
  escribirDefinicion,
  esFormula,
  noSeGuardan,
  trocear,
} from '#dominio/instrumentos/ins-analisis-de-niveles-fortran/niveles.ts';
import type { Definicion } from '#dominio/instrumentos/ins-analisis-de-niveles-fortran/niveles.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { PropsDeVista, Viaje } from '../../laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Cede, Dibujo, Zona } from '../formas/Dibujo.tsx';
import { renglonesDe } from './renglones.ts';
import type { Renglon } from './renglones.ts';

type Props = PropsDeVista<typeof mesaDelAnalisisDeNiveles>;
type Suceso = Props['sucesos'][number];

const si = (condicion: boolean): '' | undefined => (condicion ? '' : undefined);
const idDe = (u: number) => `definiciones/u${u}` as const;

/** Cuál es el trozo recién leído, para señalarlo donde haya caído. */
function recienLeido({ estado, sucesos }: Props): string | null {
  const { trozos, leidos } = estado;
  return sucesos.some(({ tipo }) => tipo === 'lee') ? (trozos[leidos - 1]?.clase ?? null) : null;
}

/** Una cantidad, como el paréntesis que es. Lleva dentro las que usa. */
function Caja({
  props,
  u,
  leido,
}: {
  readonly props: Props;
  readonly u: number;
  readonly leido: string | null;
}) {
  const { estado, pieza } = props;
  const { definiciones, abiertas, signo } = estado.lectura;
  const definicion = definiciones.find((una) => una.u === u);
  if (definicion === undefined) return null;
  const { nivel, operandos } = definicion;
  const abierta = estado.fase === 'lee' && abiertas.includes(u);
  const deArriba = abierta && abiertas.at(-1) === u;
  const suya = pieza(idDe(u));
  // Los paréntesis que ya venían escritos siguen en su sitio.
  const escrito = nivel === 'suma' && u !== 0;
  return (
    <span
      className="niveles__caja"
      data-abierta={si(abierta)}
      data-mirada={suya['data-elegida'] ?? suya['data-senalada']}
    >
      <small>u{u}</small>
      {escrito && <i data-actual={si(deArriba && leido === 'abre')}>(</i>}
      {operandos.map(({ signo: suyo, que }, lugar) => {
        const ultimo = deArriba && lugar === operandos.length - 1;
        return (
          <Fragment key={lugar}>
            {lugar > 0 && <i>{suyo}</i>}
            {typeof que === 'number' ? (
              <Caja props={props} u={que} leido={ultimo && leido === 'cierra' ? 'cerrada' : leido} />
            ) : (
              <b data-actual={si(ultimo && leido === 'nombre')}>{que}</b>
            )}
          </Fragment>
        );
      })}
      {deArriba && leido === 'signo' && <i data-actual="">{signo}</i>}
      {escrito && !abierta && <i data-actual={si(leido === 'cerrada')}>)</i>}
    </span>
  );
}

function Formula(props: Props) {
  const { estado, pieza } = props;
  const { formula, trozos, leidos, fase } = estado;
  const fondo = Math.max(...renglonesDe(estado).map((renglon) => renglon.fondo));
  const medidas: Medidas = { '--fondo': fondo + 1 };
  return (
    <div className="niveles__tira banco__desliza">
      <div
        className="niveles__formula"
        style={medidas}
        data-mal={si(trozos.length === 0)}
        {...pieza('formula')}
      >
        {trozos.length === 0 ? (
          <b>{formula === '' ? 'nada' : formula}</b>
        ) : (
          <>
            <Caja props={props} u={0} leido={recienLeido(props)} />
            {fase === 'lee' && (
              <span className="niveles__resto">
                {trozos.slice(leidos).map(({ clase, texto }, lugar) => (
                  <b key={lugar} data-clase={clase}>
                    {texto}
                  </b>
                ))}
              </span>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/** Qué se hace con cada una al calcular, o cómo va mientras se lee. */
function notaDe({ fase, lectura: { definiciones, abiertas } }: Estado, u: number): string {
  if (fase === 'lee') return abiertas.includes(u) ? 'a medias' : '';
  if (fase === 'limpia') return '';
  if (u === 0) return 'el resultado';
  return noSeGuardan(definiciones).includes(u) ? 'sigue en el acumulador' : 'se guarda';
}

const Escrita = ({ definicion }: { readonly definicion: Definicion }) =>
  definicion.operandos.map(({ signo, que }, lugar) => (
    <Fragment key={lugar}>
      {lugar > 0 && ' '}
      {signo} {typeof que === 'number' ? <u>u{que}</u> : que}
    </Fragment>
  ));

function Hoja(props: Props) {
  const { estado, sucesos, pieza, relacion } = props;
  const { fase, trozos } = estado;
  const { definiciones, abiertas } = estado.lectura;
  const renglones = renglonesDe(estado);
  const fondoDe = (u: number): number => renglones[u]?.fondo ?? 0;
  const tocadas = new Set(sucesos.flatMap((suceso) => ('piezas' in suceso ? suceso.piezas : [])));
  const lista = fase === 'lista' && trozos.length > 0;
  const dibujar = ({ u, definicion, tachada, fondo }: Renglon) => {
    const medidas: Medidas = { '--u': u, '--fondo': fondo };
    if (definicion === null) return <i key={u} className="niveles__renglon" data-falta="" style={medidas} />;
    if (tachada)
      return (
        <s key={u} className="niveles__renglon" style={medidas}>
          <i />
          <span>u{u}</span>
          <code>{escribirDefinicion(definicion)}</code>
        </s>
      );
    const orden = definiciones.length - definiciones.findIndex((una) => una.u === u);
    return (
      <span
        key={u}
        className="niveles__renglon"
        style={medidas}
        data-actual={si(tocadas.has(idDe(u)))}
        data-abierta={si(fase === 'lee' && abiertas.includes(u) && definicion.operandos.length > 0)}
        {...pieza(idDe(u))}
      >
        <i>{lista ? `${orden}.º` : ''}</i>
        <span>u{u}</span>
        <code data-valor>
          {definicion.operandos.length === 0 ? '…' : <Escrita definicion={definicion} />}
        </code>
        <small>{trozos.length === 0 ? '' : notaDe(estado, u)}</small>
      </span>
    );
  };
  return (
    <div className="niveles__hoja">
      {definiciones.flatMap(({ u, operandos }) =>
        operandos.flatMap(({ que }) => {
          if (typeof que !== 'number') return [];
          const medidas: Medidas = {
            '--desde': u,
            '--hasta': que,
            '--fondo': fondoDe(u),
            '--entra': fondoDe(que) - fondoDe(u),
          };
          return [
            <i key={que} className="niveles__rama" style={medidas} {...relacion(idDe(u), idDe(que))} />,
          ];
        }),
      )}
      {renglones.map(dibujar)}
    </div>
  );
}

const Vista = (props: Props) => (
  <Dibujo paso={props.paso}>
    <Formula {...props} />
    <Zona titulo="Las cantidades" id="definiciones" pieza={props.pieza}>
      {null}
    </Zona>
    <Cede minimo={5}>
      <Hoja {...props} />
    </Cede>
  </Dibujo>
);

/** La letra leída va a su renglón. Al quitar una cantidad, lo que copiaba va a la que la usaba. */
function viajesDe(suceso: Suceso, antes: Estado, ahora: Estado): readonly Viaje[] {
  if (suceso.tipo === 'lee') {
    const abierta = ahora.lectura.abiertas.at(-1);
    return ahora.trozos[ahora.leidos - 1]?.clase === 'nombre' && abierta !== undefined
      ? [{ desde: 'formula', hacia: idDe(abierta), que: suceso.trozo }]
      : [];
  }
  if (suceso.tipo !== 'quita' || suceso.por === null) return [];
  const usa = antes.lectura.definiciones.find(({ operandos }) =>
    operandos.some(({ que }) => que === suceso.u),
  );
  return usa === undefined
    ? []
    : [{ desde: idDe(suceso.u), hacia: idDe(usa.u), que: suceso.por.replaceAll('`', '') }];
}

export default registrarVista(mesaDelAnalisisDeNiveles, {
  Vista,
  viajes: ({ sucesos, anterior, estado }) => sucesos.flatMap((suceso) => viajesDe(suceso, anterior, estado)),
  ajustes: [
    {
      id: 'formula',
      rotulo: 'La fórmula',
      ayuda: `Nombres de hasta seis letras, números, los signos de la invitación y paréntesis. Caben ${LARGO} letras.`,
      clase: 'texto',
      renglones: 1,
      leer: ({ formula }) => formula,
      poner: (configuracion, valor) => {
        const formula = valor.replaceAll(/\s+/gu, ' ').trim().toUpperCase();
        const largo = Array.from(formula).length;
        if (largo > LARGO) return { error: `Caben ${LARGO} letras, y aquí hay ${largo}.` };
        return esFormula(trocear(formula) ?? [])
          ? { ...configuracion, formula }
          : { error: 'No es una fórmula. Hacen falta nombres, signos en medio y paréntesis casados.' };
      },
    },
  ],
});
