/**
 * Una tabla como la periódica, con una casilla por novedad. La mitad izquierda se enciende cuando la tiene GCC y la
 * derecha, cuando la tiene Clang. Las que tienen los dos llevan un marco. Si llega a medias, su mitad va rayada.
 *
 * Encima va un carril por compilador, con sus versiones y las que tiene ya. Si se mira uno solo, la casilla es toda suya.
 */
import { VERSIONES } from '#dominio/instrumentos/ins-estado-de-cpp-en-compiladores/estado.ts';
import type {
  Compilador,
  Configuracion,
  Estado,
} from '#dominio/instrumentos/ins-estado-de-cpp-en-compiladores/estado.ts';
import { mesaDeCompiladores } from '#dominio/instrumentos/ins-estado-de-cpp-en-compiladores/instrumento.ts';
import {
  comoEsta,
  lasDeLosDos,
  lasQueTiene,
  NOVEDADES,
} from '#dominio/instrumentos/ins-estado-de-cpp-en-compiladores/novedades.ts';
import { losQueSeMiran } from '#dominio/instrumentos/ins-estado-de-cpp-en-compiladores/piezas.ts';
import {
  idDeCompilador,
  idDeNovedad,
  NOMBRE,
} from '#dominio/instrumentos/ins-estado-de-cpp-en-compiladores/textos.ts';
import { registrarVista } from '../../laboratorio/vista.ts';
import type { Ajuste, PropsDeVista } from '../../laboratorio/vista.ts';
import { Marcado } from '../../texto/Marcado.tsx';
import { Dibujo } from '../formas/Dibujo.tsx';

type Props = PropsDeVista<typeof mesaDeCompiladores>;

const versionesDe = (cual: Compilador): readonly number[] => {
  const { primera, ultima } = VERSIONES[cual];
  return Array.from({ length: ultima - primera + 1 }, (_, i) => primera + i);
};

/** Qué mitad de cada casilla es la suya. */
const Mitad = ({ cual }: { readonly cual: Compilador | 'los-dos' }) => (
  <i className="veintiuna__mitad" data-de={cual} aria-hidden />
);

function Carril({ estado, cual, pieza }: Pick<Props, 'estado' | 'pieza'> & { readonly cual: Compilador }) {
  return (
    <div className="veintiuna__carril" {...pieza(idDeCompilador(cual))}>
      {estado.sube === 'los-dos' && <Mitad cual={cual} />}
      <span className="veintiuna__nombre">{NOMBRE[cual]}</span>
      <span className="veintiuna__versiones">
        {versionesDe(cual).map((version) => (
          <i
            key={version}
            data-hecha={version <= estado[cual] ? '' : undefined}
            data-ahora={version === estado[cual] ? '' : undefined}
          >
            {version}
          </i>
        ))}
      </span>
      <b data-valor>{lasQueTiene(cual, estado[cual]).length}</b>
    </div>
  );
}

function Casillas({ estado, pieza }: Pick<Props, 'estado' | 'pieza'>) {
  const miran = losQueSeMiran(estado);
  const comunes = estado.sube === 'los-dos' ? lasDeLosDos(estado) : [];
  const como = (cual: Compilador, uno: Estado, novedad: (typeof NOVEDADES)[number]) =>
    miran.includes(cual) ? comoEsta(cual, uno[cual], novedad) : undefined;
  return (
    <div className="veintiuna__tabla" data-uno-solo={miran.length === 1 ? '' : undefined}>
      {NOVEDADES.map((novedad) => (
        <span
          key={novedad.id}
          className="veintiuna__casilla"
          data-gcc={como('gcc', estado, novedad)}
          data-clang={como('clang', estado, novedad)}
          data-comun={comunes.includes(novedad) ? '' : undefined}
          data-llega={estado.llegan.includes(novedad.id) ? '' : undefined}
          {...pieza(idDeNovedad(novedad.id))}
        >
          <code>{novedad.sigla}</code>
          <small>
            <Marcado texto={novedad.nombre} />
          </small>
        </span>
      ))}
    </div>
  );
}

const Vista = ({ estado, pieza, paso }: Props) => (
  <Dibujo paso={paso} mira="[data-llega]">
    <div className="veintiuna">
      <div className="veintiuna__carriles">
        {losQueSeMiran(estado).map((cual) => (
          <Carril key={cual} estado={estado} cual={cual} pieza={pieza} />
        ))}
        {estado.sube === 'los-dos' && (
          <div className="veintiuna__carril" {...pieza('comunes')}>
            <Mitad cual="los-dos" />
            <span className="veintiuna__nombre" data-ancho>
              valen en los dos
            </span>
            <b data-valor>{lasDeLosDos(estado).length}</b>
          </div>
        )}
      </div>
      <Casillas estado={estado} pieza={pieza} />
    </div>
  </Dibujo>
);

const version = (cual: Compilador): Ajuste<Configuracion> => ({
  clase: 'numero',
  id: cual,
  rotulo: NOMBRE[cual],
  minimo: VERSIONES[cual].primera,
  maximo: VERSIONES[cual].ultima,
  leer: (configuracion) => configuracion[cual],
  poner: (configuracion, valor) => ({ ...configuracion, [cual]: valor }),
});

export default registrarVista(mesaDeCompiladores, {
  Vista,
  ajustes: [version('gcc'), version('clang')],
  ajustables: ['tu-proyecto'],
});
