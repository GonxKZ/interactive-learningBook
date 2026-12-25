/** Cómo se reparte la página entre las partes de un dibujo. */
import type { ReactNode } from 'react';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { useSeguir } from '../comun/asomar.ts';
import { siSeToca } from './comun.ts';
import type { Medidas, Reparte } from './comun.ts';

interface ConHijos {
  readonly children: ReactNode;
}

/** Lo que tiene que quedar a la vista cuando no cabe todo: el renglón por el que va y lo que se está tocando. */
const LO_QUE_SE_MIRA = '[data-actual], [data-marca="activa"]';

/**
 * El dibujo entero, de arriba abajo. No pasa del sitio que le deja la página. Primero se encoge lo que vaya en `Cede`,
 * y si ni así cabe, con la letra al doble en un teléfono, se desliza entero.
 */
export function Dibujo({
  children,
  paso,
  mira = LO_QUE_SE_MIRA,
}: ConHijos & {
  /** El paso que se ve. En cada uno se desliza lo justo para que se vea lo que se está tocando. */
  readonly paso: number;
  /** Qué hay que ver, si no es el renglón actual ni lo que está activo. */
  readonly mira?: string;
}) {
  const entero = useSeguir<HTMLDivElement>(mira, paso);
  return (
    <div ref={entero} className="formas banco__desliza">
      {children}
    </div>
  );
}

/**
 * La parte que se encoge cuando no cabe todo, y entonces se desliza por dentro. Que sea la más larga: un listado, una
 * tabla, un árbol. `minimo` son los renglones que se ven siempre.
 */
export const Cede = ({ children, minimo = 4 }: ConHijos & { readonly minimo?: number }) => {
  const medidas: Medidas = { '--minimo': minimo };
  return (
    <div className="formas__cede banco__desliza" style={medidas}>
      {children}
    </div>
  );
};

/** Partes que van una al lado de otra si cabe cada una con su `ancho`, en `rem`, y si no, una debajo de otra. */
export const Zonas = ({ children, ancho = 12 }: ConHijos & { readonly ancho?: number }) => {
  const medidas: Medidas = { '--ancho': `${ancho}rem` };
  return (
    <div className="formas__zonas" style={medidas}>
      {children}
    </div>
  );
};

/** Una parte con su nombre encima. Con `id`, el nombre es lo que se toca. */
export const Zona = ({
  titulo,
  id,
  pieza,
  children,
}: ConHijos & { readonly titulo: string } & (
    | { readonly id: IdPieza; readonly pieza: Reparte }
    | { readonly id?: undefined; readonly pieza?: undefined }
  )) => (
  <div className="formas__zona">
    <p className="formas__titulo">
      <span {...(id === undefined ? {} : siSeToca(pieza, id))}>{titulo}</span>
    </p>
    {children}
  </div>
);

/** Una frase que cambia con cada paso, con su sitio guardado para que lo de debajo no se mueva. */
export const Frase = ({ children, renglones = 1 }: ConHijos & { readonly renglones?: number }) => {
  const medidas: Medidas = { '--renglones': renglones };
  return (
    <p className="formas__frase" style={medidas}>
      {children}
    </p>
  );
};
