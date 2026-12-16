import { Fragment } from 'react';
import { direccionDe } from '#aplicacion/direcciones.ts';
import type { IdTermino } from '#dominio/compartido/identificadores.ts';
import { analizarMarcado } from '#dominio/texto/marcado.ts';

interface Props {
  /** Un texto de los datos, con el marcado mínimo del libro: `código`, *énfasis*, **fuerza**, [[termino]]. */
  readonly texto: string;
  /** Cómo se llama un término enlazado sin rótulo. */
  readonly nombrar?: (id: IdTermino) => string;
}

const ETIQUETAS = { codigo: 'code', enfasis: 'em', fuerza: 'strong' } as const;

function sinNombre(id: IdTermino): never {
  throw new Error(`No se sabe cómo se llama «${id}»: pasa \`nombrar\` o escribe [[${id}|su nombre]]`);
}

/**
 * Dibuja un texto que vive en los datos: la ficha de una pieza, la pregunta de una predicción, lo que
 * cuenta un laboratorio. Sirve igual dentro de un `.astro`, donde no lleva JavaScript, que en una isla.
 */
export function Marcado({ texto, nombrar = sinNombre }: Props) {
  const { fragmentos, errores } = analizarMarcado(texto);
  if (errores.length > 0) throw new Error(`${errores.join('. ')}. El texto es: ${texto}`);
  return fragmentos.map((fragmento, lugar) => {
    if (fragmento.clase === 'texto') return <Fragment key={lugar}>{fragmento.texto}</Fragment>;
    if (fragmento.clase === 'termino') {
      const elemento = `termino:${fragmento.id}` as const;
      return (
        <a key={lugar} href={direccionDe(elemento, import.meta.env.BASE_URL)} data-elemento={elemento}>
          {fragmento.texto ?? nombrar(fragmento.id)}
        </a>
      );
    }
    const Etiqueta = ETIQUETAS[fragmento.clase];
    return <Etiqueta key={lugar}>{fragmento.texto}</Etiqueta>;
  });
}
