import { dentro, total } from '#dominio/instrumentos/ins-cache-ideal/estado.ts';
import { mesaDeLaCacheIdeal } from '#dominio/instrumentos/ins-cache-ideal/instrumento.ts';
import { comoSeParte } from '#dominio/instrumentos/ins-cache-ideal/narracion.ts';
import {
  LADO,
  MATRICES,
  matrizDe,
  MULTIPLICACIONES,
} from '#dominio/instrumentos/ins-cache-ideal/producto.ts';
import type { Matriz } from '#dominio/instrumentos/ins-cache-ideal/producto.ts';
import { numeroEscrito } from '#dominio/texto/numeros.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { ajustes } from './ajustes.ts';
import { huecos, lineasDentro, loTocado, rayas, trozoDeLinea } from './geometria.ts';
import type { Trozo } from './geometria.ts';
import { viajes } from './movimiento.ts';

type Props = PropsDeVista<typeof mesaDeLaCacheIdeal>;
type SoloEstado = Pick<Props, 'estado' | 'pieza'>;

const conMayuscula = (texto: string): string => `${texto.charAt(0).toUpperCase()}${texto.slice(1)}`;

/** Lo que se aparta un rectángulo de la raya, en números de la matriz. */
const AIRE = 0.14;
const caja = ({ fila, columna, alto, ancho }: Trozo, aire: number) => ({
  x: columna + aire,
  y: fila + aire,
  width: ancho - 2 * aire,
  height: alto - 2 * aire,
});

const SIGNO: Readonly<Record<Matriz, string>> = { a: '', b: '×', c: '=' };

function LaMatriz({ matriz, estado, pieza }: SoloEstado & { readonly matriz: Matriz }) {
  const tocado = loTocado(estado, matriz);
  return (
    <div className="cid-matriz" {...pieza(matriz)}>
      <span className="cid-nombre">
        <span>{SIGNO[matriz]}</span> <code>{matriz}</code>
      </span>
      <svg viewBox={`-0.5 -0.5 ${LADO + 1} ${LADO + 1}`} aria-hidden="true">
        <rect className="cid-hoja" x={0} y={0} width={LADO} height={LADO} />
        {lineasDentro(estado, matriz).map((linea) => (
          <rect key={linea} className="cid-dentro" {...caja(trozoDeLinea(linea), AIRE)} />
        ))}
        <path className="cid-rayas" d={rayas(estado.tesela)} />
        {tocado !== null && <rect className="cid-tocado" {...caja(tocado, 0)} />}
      </svg>
      <b data-valor>{numeroEscrito(estado.traidas[matriz])}</b>
    </div>
  );
}

function Cache({ estado, pieza }: SoloEstado) {
  return (
    <div className="cid-cache" {...pieza('cache')}>
      <span className="cid-rotulo">
        caché <span data-valor>{`${total(dentro(estado))} de ${estado.cabida} líneas`}</span>
      </span>
      <span className="cid-huecos" aria-hidden="true">
        {huecos(estado).map((linea, hueco) => (
          <i key={hueco} data-de={linea === null ? undefined : matrizDe(linea)}>
            {linea === null ? '' : matrizDe(linea)}
          </i>
        ))}
      </span>
    </div>
  );
}

function Vista({ estado, pieza }: Props) {
  const { tesela, hechas, traidas } = estado;
  return (
    <div className="cid banco__desliza">
      <p className="cid-como">
        <span>{conMayuscula(comoSeParte(tesela))}</span>
        <span className="cid-leyenda">
          <span>
            <i aria-hidden="true" />
            en la caché
          </span>
          <span>
            <i data-tocado="" aria-hidden="true" />
            ahora
          </span>
        </span>
      </p>
      <div className="cid-producto">
        {MATRICES.map((matriz) => (
          <LaMatriz key={matriz} matriz={matriz} estado={estado} pieza={pieza} />
        ))}
      </div>
      <Cache estado={estado} pieza={pieza} />
      <div className="cid-cuenta" {...pieza('cuenta')}>
        <span>
          <b data-valor>{numeroEscrito(total(traidas))}</b> líneas traídas
        </span>
        <span>{`${numeroEscrito(hechas)} de ${numeroEscrito(MULTIPLICACIONES)} multiplicaciones`}</span>
      </div>
    </div>
  );
}

export default registrarVista(mesaDeLaCacheIdeal, { Vista, viajes, ajustes });
