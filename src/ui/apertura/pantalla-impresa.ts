/**
 * La pantalla del ordenador como sale en el grabado: el cristal entintado y las letras en blanco. Va encima del lienzo y
 * sigue a la pantalla por donde la lleve la cámara. En papel, el motor escribe sobre lo oscuro en un recuadro claro, y sin
 * esto aparecería uno detrás de cada renglón al empezar la película y al acabarla.
 */
import { camaraDe, proyectar } from '#dominio/montaje/camara.ts';
import type { Mirada } from '#dominio/montaje/camara.ts';
import type { V3 } from '#dominio/montaje/montaje.ts';
import { desdeNivel } from './descenso.ts';
import { homografia } from './homografia.ts';
import type { Cuatro, Punto } from './homografia.ts';
import { CAJA, CRISTAL, ESQUINAS_DE_LA_PANTALLA, LETRA, pieEnElCristal } from './montajes/ordenador.ts';
import type { Linea } from './montajes/ordenador.ts';
import { tramo } from './montajes/utiles.ts';
import { ESCALERA, NIVEL, SIN_RESPUESTA } from './pelicula.ts';

/** Con cuánta materia ya no queda ningún recuadro, y con cuánta deja de verse lo impreso. */
export const DEJA_DE_SER_PAPEL = [0.36, 0.6] as const;
/** Cuánto se ve lo impreso. */
export const loQueSeVe = (materia: number): number => 1 - tramo(...DEJA_DE_SER_PAPEL, materia);

export interface Marco {
  readonly ancho: number;
  readonly alto: number;
}

/** La caja del ordenador, que es lo único que se puede poner delante. */
const BULTO = [
  [CAJA.x - CAJA.ancho / 2, CAJA.x + CAJA.ancho / 2],
  [0.6, CAJA.alto],
  [CAJA.z - CAJA.fondo / 2, CAJA.z + CAJA.fondo / 2 + 0.75],
] as const;

/** Si algo de la caja queda entre esos dos puntos. */
function seInterpone(ojo: V3, punto: V3): boolean {
  let entra = 0;
  let sale = 1;
  for (const i of [0, 1, 2] as const) {
    const [desde, hasta] = BULTO[i];
    const va = punto[i] - ojo[i];
    if (va === 0) {
      if (ojo[i] < desde || ojo[i] > hasta) return false;
      continue;
    }
    const cruces = [(desde - ojo[i]) / va, (hasta - ojo[i]) / va] as const;
    entra = Math.max(entra, Math.min(...cruces));
    sale = Math.min(sale, Math.max(...cruces));
  }
  return entra <= sale;
}

/** Dónde caen en el marco las esquinas del cristal. `null` si no se le ve la cara: por detrás, de espaldas o tapado. */
export function esquinasDelCristal(mirada: Mirada, marco: Marco): Cuatro | null {
  const camara = camaraDe(desdeNivel(ESCALERA, mirada, NIVEL.ordenador), marco);
  const [a, b, c, d] = ESQUINAS_DE_LA_PANTALLA.map((esquina): Punto | null => {
    const { x, y, fondo } = proyectar(camara, esquina);
    const seLeVe = fondo > 0 && camara.ojo[2] > esquina[2] && !seInterpone(camara.ojo, esquina);
    return seLeVe ? [x * marco.ancho, y * marco.alto] : null;
  });
  return a && b && c && d ? [a, b, c, d] : null;
}

export interface PantallaImpresa {
  /** Con lo que haya escrito, vista desde ahí. */
  readonly poner: (lineas: readonly Linea[], mirada: Mirada, materia: number) => void;
  readonly medir: (caja: DOMRect) => void;
  readonly retirar: () => void;
}

const SVG = 'http://www.w3.org/2000/svg';
/** Lo que mide el rótulo antes de ponerlo en perspectiva: parecido a lo que acaba ocupando, para que no salga borroso. */
const MEDIDA: Punto = [10 * CRISTAL.ancho, 10 * CRISTAL.alto];

export function imprimirPantalla(escenario: HTMLElement): PantallaImpresa {
  const cristal = document.createElement('div');
  cristal.className = 'escenario__pantalla';
  const [ancho, alto] = MEDIDA;
  const letrero = document.createElementNS(SVG, 'svg');
  letrero.setAttribute('viewBox', `0 0 ${CRISTAL.ancho} ${CRISTAL.alto}`);
  letrero.setAttribute('width', String(ancho));
  letrero.setAttribute('height', String(alto));
  cristal.append(letrero);
  escenario.append(cristal);
  let caja = new DOMRect();
  let escrito = '';

  const escribir = (lineas: readonly Linea[]): void => {
    const clave = lineas.map(({ texto }) => texto).join('\n');
    if (clave === escrito) return;
    escrito = clave;
    letrero.replaceChildren(
      ...lineas.map(({ texto, en }, i) => {
        const letras = document.createElementNS(SVG, 'text');
        const [x, y] = pieEnElCristal(...en);
        letras.setAttribute('x', x.toFixed(2));
        letras.setAttribute('y', y.toFixed(2));
        letras.setAttribute('font-size', String(LETRA.cuerpo));
        letras.toggleAttribute('data-respuesta', i >= SIN_RESPUESTA);
        letras.textContent = texto;
        return letras;
      }),
    );
  };

  return {
    poner: (lineas, mirada, materia) => {
      const cuanto = loQueSeVe(materia);
      const esquinas =
        cuanto === 0 ? null : esquinasDelCristal(mirada, { ancho: caja.width, alto: caja.height });
      cristal.hidden = esquinas === null;
      if (esquinas === null) return;
      escribir(lineas);
      cristal.style.opacity = cuanto.toFixed(3);
      cristal.style.transform = `matrix3d(${homografia(MEDIDA, esquinas).join()})`;
    },
    medir: (nueva) => {
      caja = nueva;
      Object.assign(cristal.style, { left: `${nueva.left}px`, top: `${nueva.top}px` });
    },
    retirar: () => {
      cristal.remove();
    },
  };
}
