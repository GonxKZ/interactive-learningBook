/**
 * El texto, una casilla por letra, y debajo una fila por cuenta. En cada casilla está lo que ha sumado esa cuenta con esa
 * letra. De una vez se llenan columnas, y con tres vueltas, filas: las casillas son las mismas y cambia el orden.
 *
 * La fila de las palabras lleva una raya mientras se está dentro de una. A mano, lo que se salta es un hueco.
 */
import {
  dentro,
  letrasDelTexto,
  MANERAS,
  MAXIMO,
  MEDIDAS,
  PARTES,
  suma,
} from '#dominio/instrumentos/ins-contar-palabras-por-partes/contar.ts';
import type { Parte } from '#dominio/instrumentos/ins-contar-palabras-por-partes/contar.ts';
import {
  cuenta,
  enMiles,
  laUltima,
  mesaDeContar,
  NOMBRE_DE_MANERA,
  NOMBRE_DE_PARTE,
  vistas,
} from '#dominio/instrumentos/ins-contar-palabras-por-partes/instrumento.ts';
import type { Configuracion } from '#dominio/instrumentos/ins-contar-palabras-por-partes/instrumento.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { Ajuste, PropsDeVista } from '#ui/laboratorio/vista.ts';
import type { Medidas } from '../formas/comun.ts';
import { Dibujo } from '../formas/Dibujo.tsx';
import './vista.css';

type Props = PropsDeVista<typeof mesaDeContar>;
type Con<Claves extends keyof Props> = Pick<Props, Claves>;

/* — Cómo está escrito ———————————————————————————————————————————————————————— */

function LasManeras({ estado, pieza, actuar, medio }: Con<'estado' | 'pieza' | 'actuar' | 'medio'>) {
  return (
    <div className="contar-maneras">
      <p className="formas__titulo">
        <span {...pieza('maneras')}>Instrucciones por cada mil letras</span>
      </p>
      {MANERAS.map((manera) => {
        const elegida = manera === estado.manera;
        return (
          <div key={manera} data-elegida={elegida ? '' : undefined}>
            {medio === 'papel' ? (
              <span className="contar-rotulo">{NOMBRE_DE_MANERA[manera]}</span>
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
            <span className="contar-medido" {...pieza(`manera/${manera}`)}>
              <b>{enMiles(MEDIDAS[manera].instrucciones)}</b>
            </span>
          </div>
        );
      })}
    </div>
  );
}

/* — La rejilla ———————————————————————————————————————————————————————————————— */

/** Con menos letras, las casillas no se hacen más anchas. */
const COLUMNAS_COMO_POCO = 10;

function ElTexto({ estado, pieza }: Con<'estado' | 'pieza'>) {
  const ahora = laUltima(estado)?.sitio;
  return (
    <div className="contar-fila contar-texto" {...pieza('texto')}>
      <span className="contar-nombre">el texto</span>
      {letrasDelTexto(estado.texto).map((letra, sitio) => (
        <span
          key={sitio}
          className="contar-letra"
          data-ahora={sitio === ahora ? '' : undefined}
          data-actual={sitio === ahora ? '' : undefined}
        >
          {letra === '\n' ? '↵' : letra.trim()}
        </span>
      ))}
    </div>
  );
}

function UnaCuenta({ estado, parte, pieza }: { readonly parte: Parte } & Con<'estado' | 'pieza'>) {
  const letras = letrasDelTexto(estado.texto);
  const van = vistas(parte, estado);
  const ultima = laUltima(estado);
  const ahora = ultima?.partes.includes(parte) === true ? ultima.sitio : null;
  return (
    <div className="contar-fila" data-parte={parte} {...pieza(`parte/${parte}`)}>
      <span className="contar-nombre">
        {NOMBRE_DE_PARTE[parte]}
        {parte === 'palabras' && <small>{dentro(letras, van - 1) ? 'dentro' : 'fuera'}</small>}
      </span>
      {letras.map((_, sitio) => {
        const vista = sitio < van;
        const mas = suma(parte, letras, sitio);
        const seSalta = estado.manera === 'a-mano' && mas === 0;
        return (
          <span
            key={sitio}
            className="contar-casilla"
            data-suma={vista && !seSalta ? mas : undefined}
            data-salta={vista && seSalta ? '' : undefined}
            data-dentro={parte === 'palabras' && vista && dentro(letras, sitio) ? '' : undefined}
            data-ahora={sitio === ahora ? '' : undefined}
          >
            {vista && !seSalta ? mas : ''}
          </span>
        );
      })}
      <b className="contar-total" data-valor>
        {cuenta(parte, estado)}
      </b>
    </div>
  );
}

function LaRejilla({ estado, pieza }: Con<'estado' | 'pieza'>) {
  const columnas: Medidas = {
    '--columnas': Math.max(COLUMNAS_COMO_POCO, letrasDelTexto(estado.texto).length),
  };
  return (
    <div className="contar-rejilla" style={columnas}>
      <ElTexto estado={estado} pieza={pieza} />
      <div className="contar-partes" {...pieza('partes')}>
        {PARTES.map((parte) => (
          <UnaCuenta key={parte} estado={estado} parte={parte} pieza={pieza} />
        ))}
      </div>
    </div>
  );
}

/** Cuántas letras se han leído, contando las repetidas, y por qué vuelta va. */
function LoLeido({ estado, pieza }: Con<'estado' | 'pieza'>) {
  const [vuelta] = laUltima(estado)?.partes ?? PARTES;
  return (
    <p className="contar-leidas" {...pieza('miradas')}>
      <span>
        Se han leído <b data-valor>{`${estado.dadas} ${estado.dadas === 1 ? 'letra' : 'letras'}`}</b>
      </span>
      <span>
        {estado.manera === 'tres-vueltas'
          ? `vuelta ${PARTES.indexOf(vuelta ?? 'letras') + 1} de ${PARTES.length}`
          : 'una sola vuelta'}
      </span>
    </p>
  );
}

const Vista = ({ estado, paso, pieza, actuar, medio }: Props) => (
  <Dibujo paso={paso}>
    <LasManeras estado={estado} pieza={pieza} actuar={actuar} medio={medio} />
    <div className="contar-ancho banco__desliza">
      <LaRejilla estado={estado} pieza={pieza} />
    </div>
    <LoLeido estado={estado} pieza={pieza} />
  </Dibujo>
);

const ajustes: readonly Ajuste<Configuracion>[] = [
  {
    id: 'texto',
    rotulo: 'El texto',
    ayuda: `Caben ${MAXIMO} letras, contando los espacios y los saltos de línea.`,
    clase: 'texto',
    renglones: 2,
    leer: ({ texto }) => texto,
    poner: (configuracion, texto) => {
      const cuantas = letrasDelTexto(texto).length;
      if (cuantas === 0) return { error: 'Escribe algo.' };
      return cuantas > MAXIMO
        ? { error: `Caben ${MAXIMO} letras y hay ${cuantas}.` }
        : { ...configuracion, texto };
    },
  },
];

export default registrarVista(mesaDeContar, { Vista, ajustes, ajustables: ['de-una-vez'] });
