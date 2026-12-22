/**
 * Una tira de papel con una frase, que se rasga y se puede recomponer. Al rasgarse, el papel pasa a ser dos
 * pedazos que giran cada uno hacia su lado alrededor del final del rasgón, como cuando se tira de un papel
 * con las dos manos. Cada palabra va con el suyo, así que la frase se sigue leyendo y seleccionando.
 *
 * Por dónde se rasga lo decide `rasgar`; aquí se mide la frase, se dibuja el papel y se mueve.
 */
import { crearResorte, duracion, evaluar } from '#dominio/fisica/resorte.ts';
import { prefiereMenosMovimiento } from '#ui/movimiento/movil.ts';
import { contorno, rasgar } from './rasgado.ts';
import type { Caja, Lado, Punto } from './rasgado.ts';

const SVG = 'http://www.w3.org/2000/svg';
const LADOS: readonly Lado[] = ['izquierda', 'derecha'];
/** El tirón se nota: gira deprisa y se pasa un poco antes de quedarse quieto. */
const TIRON = crearResorte(0.62, 0.3);
/** Los pedazos se separan después de empezar a girar. */
const RETRASO = 0.1;
const IMAGENES = 60;
/** El espacio de «4 KiB» no separa: es duro. */
const ESPACIOS = /([^\S\u00a0\u202f]+)/u;

/** Dónde queda cada pedazo: grados y píxeles. */
interface Reposo {
  readonly grados: number;
  readonly x: number;
  readonly y: number;
}

interface Rota {
  readonly semilla: number;
  readonly papel: SVGSVGElement;
  readonly observador: ResizeObserver;
  /** Dónde estaba cada palabra cuando se rasgó. Si cambia, el rasgón ya no pasa entre ellas. */
  colocacion: string;
  animaciones: readonly Animation[];
}
const rotas = new WeakMap<HTMLElement, Rota>();

/**
 * Las palabras de la frase, cada una en su elemento. Un `código` va entero, y con él el signo que lo sigue o
 * la comilla que lo abre: solo se separa por donde hay un espacio.
 */
function palabrasDe(frase: HTMLElement): readonly HTMLElement[] {
  const hechas = [...frase.querySelectorAll<HTMLElement>('.ed-tira-palabra')];
  if (hechas.length > 0) return hechas;
  const partes = [...frase.childNodes].flatMap((nodo): readonly (string | HTMLElement)[] =>
    nodo instanceof HTMLElement ? [nodo] : (nodo.textContent ?? '').split(ESPACIOS),
  );
  const palabras: HTMLElement[] = [];
  const partida = document.createDocumentFragment();
  let seguida = false;
  for (const parte of partes) {
    if (parte === '') continue;
    if (typeof parte === 'string' && parte.trim() === '') {
      partida.append(' ');
      seguida = false;
      continue;
    }
    const anterior = seguida ? palabras.at(-1) : undefined;
    const palabra = anterior ?? document.createElement('span');
    palabra.append(parte);
    seguida = true;
    if (anterior !== undefined) continue;
    palabra.className = 'ed-tira-palabra';
    palabras.push(palabra);
    partida.append(palabra);
  }
  frase.replaceChildren(partida);
  return palabras;
}

/** Dónde está escrita una palabra: la altura de sus letras, no la de la línea. */
function cajaDe(palabra: HTMLElement): Caja {
  const { offsetLeft: x, offsetTop, offsetWidth: ancho, offsetHeight } = palabra;
  return { x, y: offsetTop + offsetHeight * 0.14, ancho, alto: offsetHeight * 0.72 };
}

const nuevo = (nombre: 'svg' | 'g' | 'path', atributos: Readonly<Record<string, string>>) => {
  const elemento = document.createElementNS(SVG, nombre);
  for (const [clave, valor] of Object.entries(atributos)) elemento.setAttribute(clave, valor);
  return elemento;
};

/**
 * Un giro más ancho hundiría el extremo: como mucho baja unos píxeles, mida lo que mida la tira. Y menos
 * cuantos más renglones tiene, para que se vea con cuál de un pedazo sigue el del otro.
 */
function reposoDe(lado: Lado, brazo: number, renglones: number): Reposo {
  const baja = Math.min(9, 27 / Math.max(renglones, 1));
  const grados = Math.min(1.5, (Math.asin(Math.min(1, baja / Math.max(brazo, 1))) * 180) / Math.PI);
  return lado === 'izquierda' ? { grados: -grados, x: -3, y: 0 } : { grados, x: 6, y: 2 };
}

const postura = ({ grados, x, y }: Reposo, giro: number, salida: number): string =>
  `translate(${(x * salida).toFixed(2)}px, ${(y * salida).toFixed(2)}px) rotate(${(grados * giro).toFixed(3)}deg)`;

/** Los fotogramas de un pedazo, del papel entero al roto. */
function recorrido(reposo: Reposo): { fotogramas: string[]; segundos: number } {
  const partida = { distancia: 1, velocidad: 0 };
  const segundos = duracion(TIRON, partida, 0.004) + RETRASO;
  const cuantas = Math.ceil(segundos * IMAGENES);
  const llegado = (t: number): number => 1 - evaluar(TIRON, partida, Math.max(0, t)).distancia;
  const fotogramas = Array.from({ length: cuantas + 1 }, (_, i) => {
    const t = (i / cuantas) * segundos;
    return i === cuantas ? postura(reposo, 1, 1) : postura(reposo, llegado(t), llegado(t - RETRASO));
  });
  return { fotogramas, segundos };
}

function colocar(tira: HTMLElement, frase: HTMLElement, rota: Rota, conMovimiento: boolean): void {
  // Partir la frase en palabras puede cambiar lo que ocupa: se mide después.
  const palabras = palabrasDe(frase);
  const medida = { ancho: tira.offsetWidth, alto: tira.offsetHeight };
  // Dentro de un desplegable cerrado no mide nada: se queda como estaba hasta que se vuelva a ver.
  if (medida.ancho === 0) return;
  const cajas = palabras.map(cajaDe);
  const colocacion = JSON.stringify([medida, cajas]);
  if (colocacion === rota.colocacion) return;
  rota.colocacion = colocacion;
  for (const animacion of rota.animaciones) animacion.cancel();
  const { borde, lados } = rasgar(cajas, medida, rota.semilla);
  const renglones = new Set(palabras.map(({ offsetTop }) => offsetTop)).size;
  const eje: Punto = borde.at(-1) ?? { x: 0, y: medida.alto };

  rota.papel.setAttribute('viewBox', `0 0 ${medida.ancho} ${medida.alto}`);
  rota.papel.replaceChildren();
  rota.animaciones = LADOS.flatMap((lado) => {
    const reposo = reposoDe(lado, lado === 'izquierda' ? eje.x : medida.ancho - eje.x, renglones);
    const pedazo = nuevo('g', { class: 'ed-tira-pedazo', 'data-lado': lado });
    const roto = borde.map(({ x, y }, i) => `${i === 0 ? 'M' : 'L'}${x} ${y}`).join('');
    pedazo.append(
      nuevo('path', { class: 'ed-tira-cara', d: contorno(lado, borde, medida) }),
      nuevo('path', { class: 'ed-tira-fibra', d: roto }),
    );
    rota.papel.append(pedazo);
    pedazo.style.transformOrigin = `${eje.x}px ${eje.y}px`;
    const suyas = palabras.filter((_, i) => lados[i] === lado);
    for (const palabra of suyas) {
      palabra.style.transformOrigin = `${eje.x - palabra.offsetLeft}px ${eje.y - palabra.offsetTop}px`;
    }
    const { fotogramas, segundos } = recorrido(reposo);
    return [pedazo, ...suyas].map((elemento) => {
      elemento.style.transform = postura(reposo, 1, 1);
      const animacion = elemento.animate({ transform: fotogramas }, { duration: segundos * 1000 });
      if (!conMovimiento) animacion.finish();
      return animacion;
    });
  });
}

/** Rasga la tira. La misma semilla la rasga siempre igual. */
export function rasgarTira(tira: HTMLElement, semilla: number, conMovimiento: boolean): void {
  const frase = tira.querySelector<HTMLElement>('[data-frase]');
  if (frase === null || rotas.has(tira)) return;
  const papel = nuevo('svg', { class: 'ed-tira-papel', 'aria-hidden': 'true' });
  if (!(papel instanceof SVGSVGElement)) return;
  tira.prepend(papel);
  tira.dataset['rota'] = '';
  // Las palabras cambian de sitio con el ancho de la página, el tamaño de letra o al llegar la fuente.
  const observador = new ResizeObserver(() => {
    colocar(tira, frase, rota, false);
  });
  const rota: Rota = { semilla, papel, observador, colocacion: '', animaciones: [] };
  rotas.set(tira, rota);
  colocar(tira, frase, rota, conMovimiento && !prefiereMenosMovimiento());
  observador.observe(tira);
  for (const palabra of palabrasDe(frase)) observador.observe(palabra);
}

/** Deshace el rasgón: los pedazos vuelven por donde fueron y la tira queda entera. */
export function recomponerTira(tira: HTMLElement): void {
  const rota = rotas.get(tira);
  if (rota === undefined) return;
  rotas.delete(tira);
  rota.observador.disconnect();
  const entera = (): void => {
    rota.papel.remove();
    if (rotas.has(tira)) return;
    delete tira.dataset['rota'];
    for (const palabra of tira.querySelectorAll<HTMLElement>('.ed-tira-palabra')) {
      palabra.style.transform = '';
    }
  };
  if (prefiereMenosMovimiento()) {
    entera();
    return;
  }
  for (const animacion of rota.animaciones) animacion.reverse();
  void Promise.allSettled(rota.animaciones.map(({ finished }) => finished)).then(entera);
}
