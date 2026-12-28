/** Un renglón de ALGOL como se imprimía: en negrita las palabras del lenguaje y en cursiva los nombres. */
import { Fragment } from 'react';

const DEL_LENGUAJE: ReadonlySet<string> = new Set(
  'begin end procedure real integer for step until do while if then go to'.split(' '),
);

export const Algol = ({
  texto,
  esNombre = () => true,
  antes,
}: {
  readonly texto: string;
  /** Si una palabra es un nombre del programa. Por omisión lo son todas las que no son del lenguaje. */
  readonly esNombre?: (palabra: string) => boolean;
  /** Cómo se llamaba antes un nombre que se ha cambiado: sale tachado delante. */
  readonly antes?: ReadonlyMap<string, string>;
}) =>
  texto.split(/\b([a-z]\w*)\b/u).map((trozo, lugar) => {
    if (DEL_LENGUAJE.has(trozo)) return <b key={lugar}>{trozo}</b>;
    if (lugar % 2 === 0 || !esNombre(trozo)) return trozo;
    const tachado = antes?.get(trozo);
    return (
      <Fragment key={lugar}>
        {tachado !== undefined && (
          <>
            <s>{tachado}</s>{' '}
          </>
        )}
        <i>{trozo}</i>
      </Fragment>
    );
  });
