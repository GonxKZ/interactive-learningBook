/**
 * Un dibujante en `<canvas>` con cámara propia, lo más pequeño posible.
 *
 * Está para probar que el controlador no depende de con qué se dibuja, y le sirve de punto de partida a
 * quien empiece uno de verdad. Toma de la estampa la caja de cada pieza, así que releva al SVG sin que
 * nada cambie de sitio. Lo que enseña a cada tamaño lo deciden las reglas comunes de `camara.ts`.
 */
import {
  DIBUJO_ENTERO,
  detalleDe,
  encuadrar,
  LETRA_MINIMA,
  piezaEnLaQueSeEsta,
} from '#dominio/anatomia/camara.ts';
import type { Encuadre, PiezaEnPantalla } from '#dominio/anatomia/camara.ts';
import type { Aspecto } from '#dominio/anatomia/aspecto.ts';
import { puntoDentro } from '#dominio/anatomia/geometria.ts';
import type { Caja } from '#dominio/anatomia/geometria.ts';
import type { RotuloVisto } from '#dominio/anatomia/visto.ts';
import type { ContextoDeDibujo, Dibujante } from '../dibujante.ts';

const LETRA = `${String(LETRA_MINIMA + 1)}px sans-serif`;
const ALTO_DE_LETRA = 16;
const AIRE = 4;
/** Fracción del camino que recorre la cámara en cada fotograma. */
const AVANCE = 0.2;

function leerCajas(sitio: HTMLElement): ReadonlyMap<string, Caja> {
  return new Map(
    [...sitio.querySelectorAll('[data-pieza][data-caja]')].map((elemento) => {
      const [x = 0, y = 0, ancho = 0, alto = 0] = (elemento.getAttribute('data-caja') ?? '')
        .split(' ')
        .map(Number);
      return [elemento.getAttribute('data-pieza') ?? '', { x, y, ancho, alto }];
    }),
  );
}

export function crearLienzo({ sitio, indice, anatomia, movido, entrar }: ContextoDeDibujo): Dibujante {
  const cajas = leerCajas(sitio);
  const estampa = sitio.querySelector<SVGSVGElement>('svg.dibujo');
  const lienzo = document.createElement('canvas');
  const pincel = lienzo.getContext('2d');
  if (pincel === null || estampa === null) throw new Error('No hay dónde dibujar');
  const unidades = { ancho: Number(estampa.dataset['ancho']), alto: Number(estampa.dataset['alto']) };
  lienzo.style.cssText = 'position:absolute;inset:0;touch-action:pan-y';
  sitio.append(lienzo);

  let camara: Encuadre = DIBUJO_ENTERO;
  let destino: Encuadre = DIBUJO_ENTERO;
  let llegar: () => void = () => undefined;
  let aspecto: Aspecto | null = null;
  let vista: string | null = null;
  let pedido = 0;
  const vigilancia = new AbortController();
  const { signal } = vigilancia;

  /** Píxeles por unidad con el dibujo entero a la vista. */
  const base = (): number => estampa.getBoundingClientRect().width / unidades.ancho;
  const enElLienzo = ({ x, y, ancho, alto }: Caja): Caja => {
    const k = base() * camara.escala;
    return { x: base() * camara.x + k * x, y: base() * camara.y + k * y, ancho: k * ancho, alto: k * alto };
  };
  const enLaVentana = (pieza: string): Caja | null => {
    const caja = cajas.get(pieza);
    if (caja === undefined) return null;
    const { left, top } = lienzo.getBoundingClientRect();
    const { x, y, ancho, alto } = enElLienzo(caja);
    return { x: x + left, y: y + top, ancho, alto };
  };

  const enPantalla = (id: string): PiezaEnPantalla & Caja => {
    const caja = enElLienzo(cajas.get(id) ?? { x: 0, y: 0, ancho: 0, alto: 0 });
    pincel.font = LETRA;
    const ancho = pincel.measureText(indice.pieza(id)?.nombre ?? id).width + 2 * AIRE;
    return { ...caja, nombre: { ancho, alto: ALTO_DE_LETRA + 2 * AIRE } };
  };

  /** El nombre va arriba a la izquierda, donde se vea aunque la pieza se salga por ese lado, o no va. */
  const nombreDe = (id: string): (RotuloVisto & { readonly pieza: string }) | null => {
    const pieza = enPantalla(id);
    const partes = indice.partes(id).map((parte) => enPantalla(parte.id));
    if (!['nombre', 'partes'].includes(detalleDe(pieza, partes))) return null;
    const texto = indice.pieza(id)?.nombre ?? id;
    const caja = {
      x: Math.max(pieza.x, 0) + AIRE,
      y: Math.max(pieza.y, 0) + AIRE,
      ancho: pieza.nombre.ancho - 2 * AIRE,
      alto: ALTO_DE_LETRA,
    };
    const tapa = (otra: Caja): boolean =>
      caja.x < otra.x + otra.ancho &&
      otra.x < caja.x + caja.ancho &&
      caja.y < otra.y + otra.alto &&
      otra.y < caja.y + caja.alto;
    const cabe =
      caja.x + caja.ancho + AIRE <= Math.min(pieza.x + pieza.ancho, lienzo.clientWidth) &&
      caja.y + caja.alto + AIRE <= Math.min(pieza.y + pieza.alto, lienzo.clientHeight);
    return cabe && !partes.some(tapa) ? { texto, pieza: id, caja, cuerpo: LETRA_MINIMA + 1 } : null;
  };

  const pintar = (): void => {
    const { width, height } = estampa.getBoundingClientRect();
    const densidad = devicePixelRatio;
    lienzo.width = Math.round(width * densidad);
    lienzo.height = Math.round(height * densidad);
    lienzo.style.width = `${String(width)}px`;
    lienzo.style.height = `${String(height)}px`;
    pincel.setTransform(densidad, 0, 0, densidad, 0, 0);
    const tokens = getComputedStyle(sitio);
    const color = (nombre: string): string => tokens.getPropertyValue(nombre);
    for (const { id } of anatomia.piezas) {
      const { x, y, ancho, alto } = enPantalla(id);
      const cerca =
        aspecto === null || aspecto.foco === null || id === aspecto.foco || aspecto.vecinas.has(id);
      pincel.globalAlpha = cerca ? 1 : 0.35;
      pincel.fillStyle = color(id === aspecto?.elegida ? '--acento-suave' : '--papel-elevado');
      pincel.strokeStyle = color(id === aspecto?.senalada ? '--acento' : '--tinta');
      pincel.fillRect(x, y, ancho, alto);
      pincel.strokeRect(x, y, ancho, alto);
      const nombre = nombreDe(id);
      if (nombre === null) continue;
      pincel.fillStyle = color('--tinta');
      pincel.font = LETRA;
      pincel.textBaseline = 'middle';
      pincel.fillText(nombre.texto, nombre.caja.x, nombre.caja.y + ALTO_DE_LETRA / 2);
    }
  };

  const fotograma = (): void => {
    pedido = 0;
    const lejos = Math.abs(destino.escala - camara.escala) + Math.abs(destino.x - camara.x);
    const acercar = (de: number, a: number): number => (lejos < 0.5 ? a : de + (a - de) * AVANCE);
    camara = {
      x: acercar(camara.x, destino.x),
      y: acercar(camara.y, destino.y),
      escala: acercar(camara.escala, destino.escala),
    };
    pintar();
    if (lejos < 0.5) llegar();
    else pedir();
  };
  const pedir = (): void => {
    if (pedido === 0) pedido = requestAnimationFrame(fotograma);
  };

  /** Lo que el lector hace con la cámara: se para lo que estuviera en marcha y se mira dónde ha llegado. */
  const mover = (nueva: Encuadre): void => {
    camara = nueva;
    destino = nueva;
    llegar();
    pedir();
    movido();
    const rect = lienzo.getBoundingClientRect();
    const ventana = { x: rect.x, y: rect.y, ancho: rect.width, alto: rect.height };
    const ahora = piezaEnLaQueSeEsta(ventana, enLaVentana, indice, vista);
    if (ahora === vista) return;
    vista = ahora;
    entrar(ahora);
  };

  lienzo.addEventListener(
    'wheel',
    (evento) => {
      if (!evento.ctrlKey) return;
      evento.preventDefault();
      const escala = Math.max(1, camara.escala * Math.exp(-evento.deltaY / 200));
      const { left, top } = lienzo.getBoundingClientRect();
      const fijo = { x: (evento.clientX - left) / base(), y: (evento.clientY - top) / base() };
      const crece = escala / camara.escala;
      mover({ escala, x: fijo.x + (camara.x - fijo.x) * crece, y: fijo.y + (camara.y - fijo.y) * crece });
    },
    { signal, passive: false },
  );

  let arrastrado = false;
  lienzo.addEventListener(
    'pointerdown',
    () => {
      arrastrado = false;
    },
    { signal },
  );
  lienzo.addEventListener(
    'pointermove',
    ({ buttons, movementX, movementY }) => {
      if (buttons === 0) return;
      arrastrado = true;
      mover({ ...camara, x: camara.x + movementX / base(), y: camara.y + movementY / base() });
    },
    { signal },
  );
  lienzo.addEventListener(
    'click',
    (evento) => {
      if (arrastrado) evento.stopPropagation();
    },
    { signal },
  );
  const observador = new ResizeObserver(() => {
    pintar();
    movido();
  });
  observador.observe(estampa);

  return {
    elementosDe: () => [],
    cajaDe: enLaVentana,
    piezasEn: (punto) => {
      const debajo = [...cajas.keys()].filter((id) => {
        const caja = enLaVentana(id);
        return caja !== null && puntoDentro(punto, caja, 'con-borde');
      });
      return debajo.sort((a, b) => indice.ancestros(b).length - indice.ancestros(a).length);
    },
    relacionEn: () => null,
    seLee: (pieza) => nombreDe(pieza) !== null,
    rotulos: () => {
      const { left, top } = lienzo.getBoundingClientRect();
      return anatomia.piezas.flatMap(({ id }) => {
        const nombre = nombreDe(id);
        if (nombre === null) return [];
        const { x, y } = nombre.caja;
        return [{ ...nombre, caja: { ...nombre.caja, x: x + left, y: y + top } }];
      });
    },
    mostrar: (nuevo) => {
      aspecto = nuevo;
      pedir();
    },
    mirar: (nueva, como) => {
      llegar();
      vista = nueva;
      const caja = nueva === null ? undefined : cajas.get(nueva);
      destino = caja === undefined ? DIBUJO_ENTERO : encuadrar(caja, unidades);
      if (como === 'de-golpe' || matchMedia('(prefers-reduced-motion: reduce)').matches) camara = destino;
      return new Promise((resolver) => {
        llegar = resolver;
        pedir();
      });
    },
    retirar: () => {
      vigilancia.abort();
      observador.disconnect();
      cancelAnimationFrame(pedido);
      llegar();
      lienzo.remove();
    },
  };
}
