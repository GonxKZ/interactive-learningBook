import { Fragment } from 'react';
import { direccionDe } from '#aplicacion/direcciones.ts';
import type { IdTermino } from '#dominio/compartido/identificadores.ts';
import { sinPartirCifras } from '#dominio/texto/cifras.ts';
import { separarNombres } from '#dominio/texto/nombres.ts';
import { analizarMarcado } from '#dominio/texto/marcado.ts';

interface Props {
  /** Un texto de los datos, con el marcado mínimo del libro: `código`, *énfasis*, **fuerza**, [[termino]]. */
  readonly texto: string;
  /** Cómo se llama un término enlazado sin rótulo. */
  readonly nombrar?: (id: IdTermino) => string;
  /**
   * Cada término abre su ficha sin salir de la página, en las que tienen visor de fichas (las que usan
   * `<Editorial>`). Sin visor, o sin JavaScript, el enlace sigue llevando al glosario.
   */
  readonly abre?: boolean;
}

const ETIQUETAS = { codigo: 'code', enfasis: 'em', fuerza: 'strong' } as const;

function sinNombre(id: IdTermino): never {
  throw new Error(`No se sabe cómo se llama «${id}»: pasa \`nombrar\` o escribe [[${id}|su nombre]]`);
}

/** Ningún número queda en una línea y su unidad en otra, ni un nombre como «x86-64» entre las dos. */
function sinPartir(texto: string) {
  return separarNombres(sinPartirCifras(texto)).map(({ texto: suyo, deUnaPieza }, lugar) =>
    deUnaPieza ? (
      <span key={lugar} className="sin-partir">
        {suyo}
      </span>
    ) : (
      suyo
    ),
  );
}

/**
 * Dibuja un texto que vive en los datos: la ficha de una pieza, la pregunta de una predicción, lo que
 * cuenta un laboratorio. Sirve igual dentro de un `.astro`, donde no lleva JavaScript, que en una isla.
 */
export function Marcado({ texto, nombrar = sinNombre, abre = false }: Props) {
  const { fragmentos, errores } = analizarMarcado(texto);
  if (errores.length > 0) throw new Error(`${errores.join('. ')}. El texto es: ${texto}`);
  return fragmentos.map((fragmento, lugar) => {
    if (fragmento.clase === 'texto') return <Fragment key={lugar}>{sinPartir(fragmento.texto)}</Fragment>;
    if (fragmento.clase === 'termino') {
      const elemento = `termino:${fragmento.id}` as const;
      return (
        <a
          key={lugar}
          href={direccionDe(elemento, import.meta.env.BASE_URL)}
          data-elemento={elemento}
          className={abre ? 'ed-t' : undefined}
          data-abre={abre ? elemento : undefined}
          data-senalable={abre ? '' : undefined}
        >
          {sinPartir(fragmento.texto ?? nombrar(fragmento.id))}
        </a>
      );
    }
    const Etiqueta = ETIQUETAS[fragmento.clase];
    const dentro = fragmento.clase === 'codigo' ? fragmento.texto : sinPartir(fragmento.texto);
    return <Etiqueta key={lugar}>{dentro}</Etiqueta>;
  });
}
