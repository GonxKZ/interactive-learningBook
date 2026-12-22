/**
 * El dibujante de serie: trabaja sobre los elementos con `data-pieza` que la estampa dejó en la página.
 * Vale para un SVG, para un código coloreado y para una tabla. Solo el SVG tiene cámara; en los demás,
 * abrir una pieza es destacarla.
 */
import { LETRA_MINIMA } from '#dominio/anatomia/camara.ts';
import { ampliar, contiene, envolvente } from '#dominio/anatomia/geometria.ts';
import type { Punto } from '#dominio/anatomia/geometria.ts';
import type { RotuloVisto } from '#dominio/anatomia/visto.ts';
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { cajaDeElemento } from './caja-de-elemento.ts';
import type { CamaraDelSvg } from './camara-del-svg.ts';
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
  let camara: CamaraDelSvg | null = null;
  let abierta: IdPieza | null = null;
  let turno = 0;
  const vinculos = [...sitio.querySelectorAll<Elemento>('[data-relacion]')];
  svg?.setAttribute('role', 'group');

  const enElPunto = ({ x, y }: Punto): readonly Element[] =>
    document.elementsFromPoint(x, y).filter((elemento) => sitio.contains(elemento));

  /** La forma propia de la pieza: su grupo abarca también las llamadas y las partes que sobresalen. */
  const formaDe = (elemento: Elemento): Element =>
    elemento.querySelector(':scope > .forma--de-pieza') ?? elemento;

  const pixelesPorUnidad = (escala = camara?.escala() ?? 1): number =>
    svg === null ? 1 : (svg.getBoundingClientRect().width / Number(svg.dataset['ancho'])) * escala;

  /**
   * Esconde los nombres que a esta escala medirían menos de `LETRA_MINIMA` y deja su número. Con la cámara quieta, también
   * los de fuera de la pieza abierta que el borde del dibujo corta por la mitad.
   */
  const esconderLoQueNoSeLee = (escala?: number, quieta = true): void => {
    if (svg === null) return;
    const porUnidad = pixelesPorUnidad(escala);
    const [vista] = abierta === null ? [] : (piezas.get(abierta) ?? []);
    // De lado corta el borde del sitio, por donde el dibujo se desliza; de alto, el del dibujo.
    const x = cajaDeElemento(sitio).x + sitio.clientLeft;
    const marco = ampliar({ ...cajaDeElemento(svg), x, ancho: sitio.clientWidth }, 0.5);
    const anchoDelDibujo = porUnidad * Number(svg.dataset['ancho']);
    for (const pieza of svg.querySelectorAll('[data-cabe-desde]'))
      pieza.toggleAttribute('data-agrupada', anchoDelDibujo < Number(pieza.getAttribute('data-cabe-desde')));
    for (const rotulo of svg.querySelectorAll('[data-cuerpo]')) {
      const pequeno = Number(rotulo.getAttribute('data-cuerpo')) * porUnidad < LETRA_MINIMA - 0.005;
      const cortado = (algo: Element): boolean =>
        quieta &&
        vista?.contains(algo) === false &&
        algo.closest('.vinculo') === null &&
        !contiene(marco, cajaDeElemento(algo));
      rotulo.toggleAttribute('data-ilegible', pequeno || cortado(rotulo));
      const numero = rotulo.nextElementSibling;
      if (numero?.matches('.numero-solo') === true)
        numero.toggleAttribute('data-se-lee', pequeno && !cortado(numero));
    }
  };

  const observador = new ResizeObserver(() => {
    esconderLoQueNoSeLee();
    movido();
  });
  const alDeslizar = (): void => {
    esconderLoQueNoSeLee();
  };
  if (svg !== null) {
    observador.observe(sitio);
    sitio.addEventListener('scrollend', alDeslizar);
  }

  /** Sin red no hay cámara: la ficha se lee igual y el dibujo se queda entero. */
  const pedirCamara = async (): Promise<void> => {
    if (camara !== null || svg === null || grupo === null) return;
    const modulo = await import('./camara-del-svg.ts').catch(() => null);
    if (modulo !== null) camara ??= modulo.crearCamara(svg, grupo, sitio, indice, esconderLoQueNoSeLee);
  };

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
    seLee: (pieza) => {
      const suya = `"${CSS.escape(pieza)}"`;
      const seVe = `.rotulo--nombre[data-para=${suya}]:not([data-ilegible]), .numero-solo[data-numero-de=${suya}][data-se-lee]`;
      return svg?.querySelector(seVe) !== null;
    },
    rotulos: () => {
      // Lo que no es un dibujo lo coloca el navegador, que no monta un texto encima de otro.
      if (svg === null) return [];
      const porUnidad = pixelesPorUnidad();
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
      // Lo que se acaba de elegir es lo que se puede abrir después: la cámara ya estará lista.
      if (aspecto.elegida !== null) void pedirCamara();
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
    mirar: async (vista, como) => {
      const mio = ++turno;
      abierta = vista;
      if (vista !== null) await pedirCamara();
      if (mio !== turno) return;
      if (camara === null) esconderLoQueNoSeLee();
      else await camara.mirar(vista, como);
    },
    retirar: () => {
      turno += 1;
      observador.disconnect();
      sitio.removeEventListener('scrollend', alDeslizar);
      camara?.retirar();
      svg?.setAttribute('role', 'img');
    },
  };
}
