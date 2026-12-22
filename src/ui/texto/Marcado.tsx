import { Fragment } from 'react';
import { direccionDe } from '#aplicacion/direcciones.ts';
import type { IdTermino } from '#dominio/compartido/identificadores.ts';
import { sinPartirCifras } from '#dominio/texto/cifras.ts';
import { analizarMarcado } from '#dominio/texto/marcado.ts';
import { bordesDe, separarNombres, unirCifras, vaEntero } from '#dominio/texto/uniones.ts';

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

/**
 * Dibuja un texto que vive en los datos: la ficha de una pieza, la pregunta de una predicción, lo que
 * cuenta un laboratorio. Sirve igual dentro de un `.astro`, donde no lleva JavaScript, que en una isla.
 */
export function Marcado({ texto, nombrar = sinNombre, abre = false }: Props) {
  const { fragmentos, errores } = analizarMarcado(texto);
  if (errores.length > 0) {
    // Solo en la copia de prueba: se avisa y se enseña el texto tal cual.
    console.warn(`[marcado] ${errores.join('. ')}. El texto es: ${texto}`);
    return <>{texto}</>;
  }
  const codigoCorto = (lugar: number): boolean => {
    const uno = fragmentos[lugar];
    return uno?.clase === 'codigo' && vaEntero(uno.texto);
  };
  const bordesDelTexto = (lugar: number) => {
    const uno = fragmentos[lugar];
    return bordesDe(uno?.clase === 'texto' ? uno.texto : '');
  };
  return fragmentos.map((fragmento, lugar) => {
    if (fragmento.clase === 'texto') {
      const { cierre, cuerpo, apertura } = bordesDe(fragmento.texto);
      // La puntuación pegada a un código corto la escribe él, para que no se separen.
      const antes = codigoCorto(lugar - 1) ? '' : cierre;
      const despues = codigoCorto(lugar + 1) ? '' : apertura;
      const trozos = separarNombres(unirCifras(antes + cuerpo + despues)).map(({ texto, junto }, cual) =>
        junto ? (
          <span key={cual} className="entero">
            {texto}
          </span>
        ) : (
          texto
        ),
      );
      return <Fragment key={lugar}>{trozos}</Fragment>;
    }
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
          {fragmento.texto ?? nombrar(fragmento.id)}
        </a>
      );
    }
    if (codigoCorto(lugar)) {
      return (
        <span key={lugar} className="entero">
          {bordesDelTexto(lugar - 1).apertura}
          <code>{fragmento.texto}</code>
          {bordesDelTexto(lugar + 1).cierre}
        </span>
      );
    }
    const Etiqueta = ETIQUETAS[fragmento.clase];
    const dentro = fragmento.clase === 'codigo' ? fragmento.texto : sinPartirCifras(fragmento.texto);
    return <Etiqueta key={lugar}>{dentro}</Etiqueta>;
  });
}
