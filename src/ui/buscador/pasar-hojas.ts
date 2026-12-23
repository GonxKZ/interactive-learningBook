/**
 * Pasa hojas del índice. Al abrirlo, varias seguidas: el libro corre hasta las últimas páginas.
 *
 * Las hojas van en blanco. En la página de la que salen tapan lo que hay, y en la que caen pasan por debajo
 * de lo escrito, que ya es lo de la página nueva: el lector puede leer y escribir desde el primer fotograma.
 * La curva del papel y su luz salen de `#dominio/papel/pasar.ts`, como las de cualquier página del libro, y
 * el ritmo, de sus resortes.
 */
import { crearResorte, duracion, evaluar } from '#dominio/fisica/resorte.ts';
import { hojaAlPasar } from '#dominio/papel/pasar.ts';
import type { DeQueHoja, Franja } from '#dominio/papel/pasar.ts';

const RESORTE = crearResorte(0.46);
const PARTIDA = { distancia: 1, velocidad: 0 };
const SEGUNDOS = duracion(RESORTE, PARTIDA, 0.004);
/** Entre que sale una hoja y sale la siguiente. */
const ENTRE_HOJAS = 0.06;
const CURVAS = 6;
/** Las curvas y, como mucho, dos trozos planos. */
const FRANJAS = CURVAS + 2;
/** Por dónde se cogen: una sola, por la esquina de abajo; si son varias, cada una por un sitio. */
const AGARRES = [0.9, 0.35, 0.7, 0.5] as const;
/** Píxeles que cada franja se mete debajo de las de al lado. Sin esto se ve la costura. */
const SOLAPE = 2;

type Mitad = 'izquierda' | 'derecha';

/** Las dos capas del pliego en las que se dibujan las hojas. */
export interface CapasDeHojas {
  readonly encima: HTMLElement;
  readonly debajo: HTMLElement;
}

export function capasDeHojas(raiz: HTMLElement): CapasDeHojas {
  const encima = raiz.querySelector<HTMLElement>('[data-hojas="encima"]');
  const debajo = raiz.querySelector<HTMLElement>('[data-hojas="debajo"]');
  if (encima === null || debajo === null) throw new Error('Al índice le faltan las capas de las hojas');
  return { encima, debajo };
}

const enLaHoja = (parte: number): number => Math.min(1, Math.max(0, parte));
const tantoPorCiento = (parte: number): string => `${(enLaHoja(parte) * 100).toFixed(2)}%`;
const tinte = (luz: number): string =>
  luz < 0
    ? `color-mix(in oklab, var(--i-sombra) ${(-luz * 46).toFixed(1)}%, transparent)`
    : `color-mix(in oklab, var(--papel-elevado) ${(luz * 60).toFixed(1)}%, transparent)`;

/** El recorte de una franja, ensanchado a los dos lados del doblez y sin salirse del papel. */
function recorteDe({ recorte, degradado }: Franja, { ancho, alto }: DeQueHoja): string {
  const grados = (degradado.grados * Math.PI) / 180;
  const [haciaX, haciaY] = [Math.sin(grados), -Math.cos(grados)];
  const aLoAncho = recorte.map(([x, y]) => x * ancho * haciaX + y * alto * haciaY);
  const medio = (Math.min(...aLoAncho) + Math.max(...aLoAncho)) / 2;
  const puntos = recorte.map(([x, y], i) => {
    const fuera = (aLoAncho[i] ?? 0) < medio ? -SOLAPE : SOLAPE;
    return `${tantoPorCiento(x + (fuera * haciaX) / ancho)} ${tantoPorCiento(y + (fuera * haciaY) / alto)}`;
  });
  return `polygon(${puntos.join()})`;
}

/** Hasta dónde llega una franja a cada lado del lomo, en píxeles. El ojo está encima del lomo. */
function alcanceDe({ recorte, matriz }: Franja, { ancho, alto }: DeQueHoja): readonly [number, number] {
  const [porX = 0, , , , porY = 0] = matriz;
  const xs = recorte.map(([x, y]) => porX * x * ancho + porY * y * alto + (matriz[12] ?? 0));
  return [Math.min(...xs), Math.max(...xs)];
}

/** Lo que se ve de una hoja en una de las dos páginas. */
class MediaHoja {
  readonly elemento = document.createElement('div');
  readonly #franjas = Array.from({ length: FRANJAS }, () => {
    const papel = document.createElement('div');
    const luz = document.createElement('div');
    papel.append(luz);
    return { papel, luz };
  });
  readonly #mitad: Mitad;

  constructor(mitad: Mitad) {
    this.#mitad = mitad;
    this.elemento.className = 'pliego__hoja';
    this.elemento.append(...this.#franjas.map(({ papel }) => papel));
  }

  poner(trozos: readonly Franja[], medidas: DeQueHoja): void {
    this.#franjas.forEach(({ papel, luz }, i) => {
      const trozo = trozos[i];
      const [desde, hasta] = trozo === undefined ? [0, 0] : alcanceDe(trozo, medidas);
      const seVe = this.#mitad === 'derecha' ? hasta > 0.5 : desde < -0.5;
      papel.hidden = !seVe;
      if (trozo === undefined || !seVe) return;
      papel.style.transform = `matrix3d(${trozo.matriz.join()})`;
      papel.style.clipPath = recorteDe(trozo, medidas);
      const { grados, de, a } = trozo.degradado;
      const [desdeAqui, hastaAqui] = [de, a].map((tope) => `${(tope * 100).toFixed(2)}%`);
      luz.style.background = `linear-gradient(${grados.toFixed(1)}deg, ${tinte(trozo.luz[0])} ${desdeAqui}, ${tinte(trozo.luz[1])} ${hastaAqui})`;
    });
  }
}

/** `sentido` 1 las lleva de derecha a izquierda, como quien avanza; -1, al revés. */
export function pasarHojas({ encima, debajo }: CapasDeHojas, cuantas: number, sentido: number): void {
  // Quien pasa otra página antes de que caiga la anterior no la ve amontonarse.
  encima.replaceChildren();
  debajo.replaceChildren();
  const medidas = { ancho: encima.clientWidth / 2, alto: encima.clientHeight };
  if (medidas.ancho === 0 || medidas.alto === 0) return;
  const deQueSale: Mitad = sentido >= 0 ? 'derecha' : 'izquierda';
  const enQueCae: Mitad = sentido >= 0 ? 'izquierda' : 'derecha';
  encima.dataset['mitad'] = deQueSale;
  debajo.dataset['mitad'] = enQueCae;
  const hojas = Array.from({ length: cuantas }, (_, cual) => {
    const mitades = [new MediaHoja(deQueSale), new MediaHoja(enQueCae)] as const;
    // Donde estaban, la primera es la de arriba. Donde caen, la última.
    encima.prepend(mitades[0].elemento);
    debajo.append(mitades[1].elemento);
    return { mitades, agarre: AGARRES[cual % AGARRES.length] ?? 1, sale: cual * ENTRE_HOJAS };
  });
  let salida: number | null = null;

  const poner = (ahora: number): void => {
    salida ??= ahora;
    const pasado = (ahora - salida) / 1000;
    const enElAire = hojas.filter(({ mitades, agarre, sale }) => {
      const suyo = pasado - sale;
      if (suyo >= SEGUNDOS) {
        for (const { elemento } of mitades) elemento.remove();
        return false;
      }
      const recorrido = suyo <= 0 ? 0 : 1 - evaluar(RESORTE, PARTIDA, suyo).distancia;
      const trozos = hojaAlPasar(sentido >= 0 ? recorrido : 1 - recorrido, agarre, medidas).franjas(CURVAS);
      for (const mitad of mitades) mitad.poner(trozos, medidas);
      return true;
    });
    if (enElAire.length > 0 && encima.isConnected) requestAnimationFrame(poner);
  };
  // La primera postura se pinta ya: si no, se vería un fotograma sin hojas.
  poner(performance.now());
}
