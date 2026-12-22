/**
 * Lo que hace falta para levantar una lámina del índice: qué es cada pieza, el hilo que lleva de una a otra y el plano
 * con el que el navegador rehace el montaje. Va en un archivo aparte, y se pide al llegar a la hoja de la lámina: las
 * de todo el libro juntas pesan cuatro veces más que el índice.
 */
import type { ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { direccionDe } from '#aplicacion/direcciones.ts';
import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { IdCapitulo } from '#dominio/compartido/identificadores.ts';
import { enLlano } from '#ui/anatomia/en-llano.ts';
import type { Levantada } from '#ui/libro/guiones.ts';
import { Marcado } from '#ui/texto/Marcado.tsx';

interface Props {
  readonly lamina: Lamina;
  readonly levantada: Levantada;
  /** La dirección del capítulo donde está. */
  readonly href: string;
}

function Piezas({ lamina: { id, piezas }, levantada: { guion, plano, relatos }, href }: Props): ReactNode {
  const nombres = new Map(piezas.map((pieza) => [pieza.id, pieza.nombre]));
  return (
    <>
      <div className="relatos">
        {piezas.map(({ id: pieza, nombre, queEs }, i) => (
          <div
            key={pieza}
            className="relato a-la-vuelta"
            data-presente={i === 0 ? '' : undefined}
            data-pieza={pieza}
            data-nombre={enLlano(nombre)}
            data-se-ve-en={relatos?.RELATOS[pieza]?.seVeEn}
          >
            <p>
              <Marcado texto={queEs} />
            </p>
          </div>
        ))}
        <button type="button" className="vuelta" hidden>
          sigue
        </button>
      </div>
      <ol className="hilo-de-paradas" aria-label="Piezas de la lámina">
        {guion.paradas
          .filter(({ enElHilo }) => enElHilo !== false)
          .map(({ pieza }, i) => (
            <li key={pieza}>
              <a href={`${href}#${id}-${pieza}`} data-senala={pieza} data-numero={i + 1}>
                <Marcado texto={nombres.get(pieza) ?? pieza} />
              </a>
            </li>
          ))}
      </ol>
      {plano !== undefined && (
        <script
          type="application/json"
          className="plano"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(plano).replaceAll('<', '\\u003c') }}
        />
      )}
    </>
  );
}

export const piezasDe = (lamina: Lamina, levantada: Levantada, capitulo: IdCapitulo, raiz: string): string =>
  renderToStaticMarkup(
    <Piezas lamina={lamina} levantada={levantada} href={direccionDe(`capitulo:${capitulo}`, raiz)} />,
  );
