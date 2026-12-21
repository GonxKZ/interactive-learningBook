/**
 * El dibujante de serie: trabaja sobre los elementos con `data-pieza` que la estampa dejó en la página.
 * Vale para un SVG, para un código coloreado y para una tabla. Solo el SVG tiene cámara; en los demás,
 * abrir una pieza es destacarla.
 */
import { envolvente } from '#dominio/anatomia/geometria.ts';
import type { Punto } from '#dominio/anatomia/geometria.ts';
import type { RotuloVisto } from '#dominio/anatomia/visto.ts';
import { cajaDeElemento, crearCamara } from './camara-del-svg.ts';
import type { ContextoDeDibujo, Dibujante } from './dibujante.ts';
import { marcasDePieza, marcasDeRelacion, ponerAtributos } from './marcas.ts';
import type { MarcasDeRelacion } from './marcas.ts';

type Elemento = HTMLElement | SVGElement;

/** Un mismo vínculo se traza una vez por cada vista desde la que se ve: los de las demás, apagados. */
const APAGADO: MarcasDeRelacion = { 'data-encendida': undefined, 'data-tocada': undefined };

export function dibujarEnElDocumento({ sitio, indice, movido }: ContextoDeDibujo): Dibujante {
  const piezas = new Map<string, Elemento[]>();
  for (const elemento of sitio.querySelectorAll<Elemento>('[data-pieza]')) {
    const id = elemento.dataset['pieza'] ?? '';
    piezas.set(id, [...(piezas.get(id) ?? []), elemento]);
  }
  const svg = sitio.querySelector<SVGSVGElement>('svg.dibujo');
  const grupo = svg?.querySelector<SVGGElement>('.dibujo__camara') ?? null;
  const camara = svg === null || grupo === null ? null : crearCamara(svg, grupo, sitio, indice, movido);
  const vinculos = [...sitio.querySelectorAll<Elemento>('[data-relacion]')];
  svg?.setAttribute('role', 'group');

  const enElPunto = ({ x, y }: Punto): readonly Element[] =>
    document.elementsFromPoint(x, y).filter((elemento) => sitio.contains(elemento));

  /** La forma propia de la pieza: su grupo abarca también las llamadas y las partes que sobresalen. */
  const formaDe = (elemento: Elemento): Element =>
    elemento.querySelector(':scope > .forma--de-pieza') ?? elemento;

  return {
    elementosDe: (pieza) => piezas.get(pieza) ?? [],
    cajaDe: (pieza) =>
      envolvente((piezas.get(pieza) ?? []).map((elemento) => cajaDeElemento(formaDe(elemento)))),
    piezasEn: (punto) => {
      const encontradas: string[] = [];
      let actual =
        enElPunto(punto).flatMap((elemento) => elemento.closest<Elemento>('[data-pieza]') ?? [])[0] ?? null;
      while (actual !== null && sitio.contains(actual)) {
        encontradas.push(actual.dataset['pieza'] ?? '');
        actual = actual.parentElement?.closest<Elemento>('[data-pieza]') ?? null;
      }
      return encontradas;
    },
    relacionEn: (punto) => {
      const vinculo = enElPunto(punto).flatMap(
        (elemento) => elemento.closest<Elemento>('[data-relacion][data-encendida]') ?? [],
      )[0];
      return vinculo === undefined ? null : Number(vinculo.dataset['relacion']);
    },
    // Sin SVG, el texto es el propio dibujo y se lee siempre.
    seLee: (pieza) =>
      svg?.querySelector(`.rotulo--nombre[data-para="${CSS.escape(pieza)}"]:not([data-ilegible])`) !== null,
    rotulos: () => {
      // Lo que no es un dibujo lo coloca el navegador, que no monta un texto encima de otro.
      if (svg === null) return [];
      const porUnidad = camara?.pixelesPorUnidad() ?? 1;
      return [...svg.querySelectorAll<SVGElement>('.rotulo:not([data-ilegible])')].flatMap(
        (rotulo): readonly RotuloVisto[] => {
          const vinculo = rotulo.closest('.vinculo');
          const caja = envolvente([...rotulo.querySelectorAll('text')].map(cajaDeElemento));
          if (caja === null || (vinculo !== null && !vinculo.hasAttribute('data-encendida'))) return [];
          return [
            {
              texto: [...rotulo.querySelectorAll(':scope > text')].map((uno) => uno.textContent).join(' '),
              pieza: rotulo.classList.contains('rotulo--nombre') ? (rotulo.dataset['para'] ?? null) : null,
              caja,
              cuerpo: Number(rotulo.dataset['cuerpo']) * porUnidad,
            },
          ];
        },
      );
    },
    mostrar: (aspecto) => {
      for (const [id, elementos] of piezas) {
        const marcas = marcasDePieza(aspecto, id);
        for (const elemento of elementos) ponerAtributos(elemento, marcas);
      }
      for (const vinculo of vinculos) {
        const { vista, relacion } = vinculo.dataset;
        const deEstaVista = vista === undefined || vista === (aspecto.vistaDelFoco ?? '');
        ponerAtributos(vinculo, deEstaVista ? marcasDeRelacion(aspecto, Number(relacion)) : APAGADO);
      }
      svg?.toggleAttribute('data-foco', aspecto.foco !== null);
      svg?.toggleAttribute('data-vista-abierta', aspecto.vista !== null);
    },
    mirar: (vista, como) => camara?.mirar(vista, como) ?? Promise.resolve(),
    retirar: () => {
      camara?.retirar();
      svg?.setAttribute('role', 'img');
    },
  };
}
