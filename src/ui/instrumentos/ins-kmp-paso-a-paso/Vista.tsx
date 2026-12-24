/**
 * Dos o tres carriles, uno por cada manera de buscar. En cada uno, el texto con un montón de chapas sobre cada letra,
 * una por cada vez que se ha mirado, y debajo una tira de papel con el patrón, que se desliza hasta su sitio.
 */
import type { CSSProperties } from 'react';
import { mesaDeBuscar } from '#dominio/instrumentos/ins-kmp-paso-a-paso/instrumento.ts';
import { total } from '#dominio/instrumentos/ins-kmp-paso-a-paso/motor.ts';
import type { Manera } from '#dominio/instrumentos/ins-kmp-paso-a-paso/motor.ts';
import { registrarVista } from '#ui/laboratorio/vista.ts';
import type { PropsDeVista } from '#ui/laboratorio/vista.ts';
import { ajustes } from './ajustes.ts';
import { carrilesDe } from './geometria.ts';
import type { CarrilDibujado, LetraDelPatron, LetraDelTexto } from './geometria.ts';

type Props = PropsDeVista<typeof mesaDeBuscar>;
type Medidas = CSSProperties & Readonly<Record<`--${string}`, number>>;

const medidas = (suyas: Medidas): Medidas => suyas;

const NOMBRES: Readonly<Record<Manera, string>> = { ingenua: 'La ingenua', kmp: 'KMP', horspool: 'Horspool' };

/** Cómo ha acabado. Con la letra muy grande en un teléfono la palabra no cabe, y se queda la marca. */
const Fin = ({ fin }: Pick<CarrilDibujado, 'fin'>) =>
  fin === null ? (
    <em />
  ) : (
    <em>
      <svg viewBox="0 0 10 10" aria-hidden>
        <path d={fin === 'encontrado' ? 'M1.2 5.6 3.9 8.3 8.8 1.9' : 'M1.8 1.8 8.2 8.2M8.2 1.8 1.8 8.2'} />
      </svg>
      <span>{fin === 'encontrado' ? 'encontrado' : 'no está'}</span>
    </em>
  );

/**
 * En un teléfono estrecho una letra del texto no llega a los 24 píxeles de ancho que pide un dedo. Con diez letras
 * llegaría, y entonces no cabría el ejemplo del capítulo. Cada una mide 44 de alto o más, no hay hueco entre dos, y con
 * las flechas se va de una a la siguiente.
 */
const AL_DEDO = [
  'permite-blanco-pequeno: mide 44 píxeles de alto o más, y con las flechas se llega a todas',
  'permite-blancos-juntos: son las letras seguidas de un texto, sin hueco entre una y otra',
].join('; ');

/** Un espacio se dibuja como el hueco que es, con su marca en el renglón. */
const Letra = ({ letra }: { readonly letra: string }) =>
  letra === ' ' ? <b data-espacio>{'\u00a0'}</b> : <b>{letra}</b>;

function DelTexto({ suya, pieza }: { readonly suya: LetraDelTexto } & Pick<Props, 'pieza'>) {
  const { id, letra, veces, ahora } = suya;
  return (
    <span className="buscar-letra" data-ahora={ahora} style={medidas({ '--veces': veces })} {...pieza(id)}>
      <i aria-hidden />
      <Letra letra={letra} />
    </span>
  );
}

const DelPatron = ({ letra, como, quedan }: LetraDelPatron) => (
  <span data-como={como}>
    <Letra letra={letra} />
    {quedan === null ? null : <small>{quedan}</small>}
  </span>
);

function UnCarril({
  suyo,
  miradas,
  pieza,
}: { readonly suyo: CarrilDibujado; readonly miradas: number } & Pick<Props, 'pieza'>) {
  const { manera, texto, patron, idDelPatron, sitio, sitioDeAntes, fin } = suyo;
  return (
    <div className="buscar-carril" data-fin={fin ?? undefined} {...pieza(manera)}>
      <p className="buscar-nombre">
        <span>{NOMBRES[manera]}</span>
        <Fin fin={fin} />
        <strong data-valor>{miradas === 1 ? '1 mirada' : `${String(miradas)} miradas`}</strong>
      </p>
      <div className="buscar-texto" data-auditoria={AL_DEDO}>
        {texto.map((letra) => (
          <DelTexto key={letra.id} suya={letra} pieza={pieza} />
        ))}
      </div>
      <div
        className="buscar-patron"
        style={medidas({ '--sitio': sitio, '--antes': sitioDeAntes })}
        {...pieza(idDelPatron)}
      >
        {patron.map((letra, lugar) => (
          <DelPatron key={lugar} {...letra} />
        ))}
      </div>
    </div>
  );
}

function Vista({ estado, anterior, pieza, paso, medio }: Props) {
  const { configuracion, carriles } = estado;
  return (
    <div
      className="buscar"
      data-medio={medio}
      style={medidas({
        '--letras': Array.from(configuracion.texto).length,
        '--largo': Array.from(configuracion.patron).length,
        '--carriles': carriles.length,
        '--este-paso': paso,
      })}
    >
      {carrilesDe(estado, anterior).map((suyo, i) => {
        const carril = carriles[i];
        return (
          <UnCarril
            key={suyo.manera}
            suyo={suyo}
            miradas={carril === undefined ? 0 : total(carril)}
            pieza={pieza}
          />
        );
      })}
    </div>
  );
}

export default registrarVista(mesaDeBuscar, { Vista, ajustes, altoFijo: true });
