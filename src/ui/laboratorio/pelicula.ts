/**
 * Pasa la máquina de un estado al siguiente sin cortes: cada pieza va de donde estaba a donde está, cada dato
 * sale de una y llega a otra, y un valor no cambia hasta que le llega el nuevo.
 *
 * Todo depende de un número, la posición del cabezal. Entre la marca 3 y la 4, el dibujo es el de la marca 4
 * con cada cosa apartada hacia donde estaba en la 3; cuánto, lo dice la posición. Por eso el mismo código
 * reproduce, rebobina y sigue al dedo que arrastra la línea de tiempo, y se puede interrumpir en cualquier
 * punto.
 *
 * La vista no hace nada de esto: solo reparte `pieza(id)` y marca con `data-valor` el texto que es un dato.
 */
import { prefiereMenosMovimiento } from '../movimiento/movil.ts';
import { Cabezal } from './cabezal.ts';
import { enElCamino, parteDelTramo, saltosDe } from './toma.ts';
import type { Caja, Punto } from './toma.ts';
import { trozosDe } from './trozos.ts';
import type { Viaje } from './vista.ts';

/** Con más piezas a la vista, medirlas todas en cada paso ya se nota: el estado cambia sin trayecto. */
const MAXIMO_DE_PIEZAS = 400;
/** El dato llega un poco antes que el final del paso, para que se le vea llegar. */
const TRAMO_ENTERO = [0, 0.9] as const;
/** Cuándo cambia un valor al que no le llega ningún dato: a mitad del paso. */
const A_MEDIAS = 0.5;

export interface Lienzo {
  readonly dibujo: HTMLElement;
  /** Vacío y encima del dibujo: aquí van los datos mientras viajan. */
  readonly encima: HTMLElement;
}

export interface Proyector {
  /** Dibuja una marca en todos los lienzos y vuelve con la página ya cambiada. */
  readonly pintar: (marca: number) => void;
  readonly lienzos: () => readonly Lienzo[];
  /** Lo que viaja en cada historia al llegar a esa marca desde la anterior. */
  readonly viajes: (marca: number, cual: number) => readonly Viaje[];
  /** El cabezal se ha movido: lo sigue el mando de la línea de tiempo. */
  readonly alMover: (posicion: number) => void;
}

interface Dibujada {
  readonly elemento: HTMLElement | SVGElement;
  readonly caja: Caja;
  /** El dato que lleva escrito, si la vista lo ha marcado con `data-valor`. */
  readonly valor: { readonly nodo: Text; readonly texto: string; readonly caja: Caja } | null;
}

type Medida = ReadonlyMap<string, Dibujada>;

interface Toma {
  readonly aplicar: (t: number) => void;
  /** Devuelve los valores a lo que pintó la vista, sin mover nada más. */
  readonly soltar: () => void;
  /** Quita todo lo que la película puso en la página, salvo los valores. */
  readonly recoger: () => void;
}

const centro = ({ x, y, ancho, alto }: Caja): Punto => ({ x: x + ancho / 2, y: y + alto / 2 });

/** Cuántos píxeles de pantalla mide una unidad del dibujo: en un SVG, lo que diga su `viewBox`. */
function escalaDe(elemento: Element): number {
  if (!(elemento instanceof SVGElement)) return 1;
  const matriz = elemento.ownerSVGElement?.getScreenCTM();
  return matriz === null || matriz === undefined || matriz.a === 0 ? 1 : matriz.a;
}

/** Los datos que viajan salen de la esquina del dibujo. Si se ha partido entre dos páginas, de la del primer trozo. */
const esquinaDe = (dibujo: HTMLElement): Punto => trozosDe(dibujo)[0] ?? { x: 0, y: 0 };

function medir({ dibujo }: Lienzo): Medida | null {
  const elementos = dibujo.querySelectorAll<HTMLElement | SVGElement>('[data-pieza]');
  if (elementos.length > MAXIMO_DE_PIEZAS) return null;
  const origen = esquinaDe(dibujo);
  const cajaDe = (elemento: Element): Caja => {
    const { x, y, width: ancho, height: alto } = elemento.getBoundingClientRect();
    return { x: x - origen.x, y: y - origen.y, ancho, alto };
  };
  const medida = new Map<string, Dibujada>();
  for (const elemento of elementos) {
    const id = elemento.getAttribute('data-pieza') ?? '';
    if (medida.has(id)) continue;
    const marcados = [elemento, ...elemento.querySelectorAll('[data-valor]')].filter(
      (uno) => uno.hasAttribute('data-valor') && uno.closest('[data-pieza]') === elemento,
    );
    const nodo = marcados[0]?.firstChild;
    const caja = cajaDe(elemento);
    medida.set(id, {
      elemento,
      caja,
      valor:
        nodo instanceof Text && marcados[0] !== undefined
          ? { nodo, texto: nodo.data, caja: cajaDe(marcados[0]) }
          : null,
    });
  }
  return medida;
}

/** Si la vista ha dibujado la flecha de esa relación, el dato va por ella. */
function flechaDe(dibujo: HTMLElement, { desde, hacia }: Viaje): ((parte: number) => Punto) | null {
  const de = (a: string, b: string) => dibujo.querySelector(`[data-relacion="${CSS.escape(`${a} ${b}`)}"]`);
  const directa = de(desde, hacia);
  const flecha = directa ?? de(hacia, desde);
  if (!(flecha instanceof SVGGeometryElement)) return null;
  const matriz = flecha.getScreenCTM();
  const largo = flecha.getTotalLength();
  if (matriz === null || largo === 0) return null;
  const origen = esquinaDe(dibujo);
  return (parte) => {
    const punto = flecha
      .getPointAtLength(largo * (directa === null ? 1 - parte : parte))
      .matrixTransform(matriz);
    return { x: punto.x - origen.x, y: punto.y - origen.y };
  };
}

function montarToma(lienzo: Lienzo, antes: Medida, despues: Medida, viajes: readonly Viaje[]): Toma {
  const cajas = (medida: Medida) => new Map([...medida].map(([id, { caja }]) => [id, caja]));
  const padreDe = (id: string): string | null =>
    despues.get(id)?.elemento.parentElement?.closest('[data-pieza]')?.getAttribute('data-pieza') ?? null;
  // Lo que se mueve pasa por encima de lo quieto, y lo que va más lejos, por encima de lo que apenas se aparta.
  const porRecorrido = [...saltosDe(cajas(antes), cajas(despues), padreDe)].sort(
    ([, uno], [, otro]) => Math.hypot(uno.x, uno.y) - Math.hypot(otro.x, otro.y),
  );
  const movidas = porRecorrido.flatMap(([id, salto], lugar) => {
    const elemento = despues.get(id)?.elemento;
    if (elemento === undefined) return [];
    const suelta = elemento instanceof HTMLElement && getComputedStyle(elemento).position === 'static';
    if (suelta) elemento.style.position = 'relative';
    elemento.style.zIndex = String(lugar + 1);
    return [{ elemento, salto, escala: escalaDe(elemento), suelta }];
  });
  const nuevas = [...despues].flatMap(([id, { elemento }]) => {
    const padre = padreDe(id);
    return antes.has(id) || (padre !== null && !antes.has(padre)) ? [] : [elemento];
  });

  const llegadas = new Map<string, number>();
  const datos = viajes.flatMap((viaje) => {
    const [salida, llegada] = [antes.get(viaje.desde), despues.get(viaje.hacia)];
    if (salida === undefined || llegada === undefined) return [];
    const tramo = viaje.tramo ?? TRAMO_ENTERO;
    llegadas.set(viaje.hacia, Math.max(tramo[1], llegadas.get(viaje.hacia) ?? 0));
    const dato = document.createElement('span');
    dato.className = 'banco-dato';
    dato.textContent = viaje.que;
    dato.hidden = true;
    lienzo.encima.append(dato);
    const [desde, hacia] = [centro((salida.valor ?? salida).caja), centro((llegada.valor ?? llegada).caja)];
    const camino = flechaDe(lienzo.dibujo, viaje) ?? ((parte: number) => enElCamino(desde, hacia, parte));
    return [{ dato, tramo, camino }];
  });

  const textos = [...despues].flatMap(([id, { valor }]) => {
    const previo = antes.get(id)?.valor;
    if (valor === null || previo === null || previo === undefined || previo.texto === valor.texto) return [];
    return [
      { nodo: valor.nodo, antes: previo.texto, despues: valor.texto, llega: llegadas.get(id) ?? A_MEDIAS },
    ];
  });

  const soltar = (): void => {
    for (const { nodo, despues: suyo } of textos) nodo.data = suyo;
  };

  return {
    soltar,
    aplicar: (t) => {
      for (const { elemento, salto, escala } of movidas) {
        const falta = (1 - t) / escala;
        elemento.style.translate = `${salto.x * falta}px ${salto.y * falta}px`;
      }
      for (const elemento of nuevas) elemento.style.opacity = String(t);
      for (const texto of textos) {
        const falta = t < texto.llega;
        const toca = falta ? texto.antes : texto.despues;
        if (texto.nodo.data !== toca) texto.nodo.data = toca;
        texto.nodo.parentElement?.toggleAttribute('data-en-camino', falta);
      }
      for (const { dato, tramo, camino } of datos) {
        const parte = parteDelTramo(tramo, t);
        dato.hidden = parte <= 0 || parte >= 1;
        if (dato.hidden) continue;
        const { x, y } = camino(parte);
        dato.style.translate = `${x}px ${y}px`;
      }
    },
    recoger: () => {
      for (const { elemento, suelta } of movidas) {
        elemento.style.translate = '';
        elemento.style.zIndex = '';
        if (suelta) elemento.style.position = '';
      }
      for (const elemento of nuevas) elemento.style.opacity = '';
      for (const { nodo } of textos) nodo.parentElement?.removeAttribute('data-en-camino');
      for (const { dato } of datos) dato.remove();
    },
  };
}

export class Pelicula {
  readonly #proyector: Proyector;
  readonly #cabezal: Cabezal;
  /** La marca que hay dibujada. */
  #pintada: number;
  /** La marca a la que llevan las tomas abiertas, una por lienzo que se pueda animar. */
  #abierta: number | null = null;
  #tomas: readonly Toma[] = [];
  #cuadro: number | null = null;

  constructor(proyector: Proyector, marca: number) {
    this.#proyector = proyector;
    this.#cabezal = new Cabezal(marca);
    this.#pintada = marca;
    proyector.alMover(marca);
  }

  /** Va hasta una marca pasando por todas las que hay en medio. */
  irA(marca: number): void {
    const ahora = performance.now();
    if (prefiereMenosMovimiento()) this.#cabezal.fijar(marca);
    else this.#cabezal.perseguir(marca, ahora);
    this.#seguir();
  }

  /**
   * El dedo manda: el dibujo se queda en ese punto, aunque sea a medio paso. Si va tan deprisa que se salta
   * pasos, el dibujo lo persigue y pasa por todos.
   */
  arrastrar(posicion: number): void {
    const ahora = performance.now();
    const alLado = this.#cabezal.quieto(ahora) && Math.abs(posicion - this.#cabezal.en(ahora)) < 1;
    if (prefiereMenosMovimiento()) this.#cabezal.fijar(Math.round(posicion));
    else if (alLado) this.#cabezal.fijar(posicion);
    else this.#cabezal.perseguir(posicion, ahora);
    this.#seguir();
  }

  /**
   * React está a punto de cambiar la página. Los valores que la película tiene cambiados vuelven a ser los que
   * React escribió: si no, lo que él escriba ahora se confundiría con lo que aplazó ella.
   */
  soltar(): void {
    for (const toma of this.#tomas) toma.soltar();
  }

  /** React ya ha cambiado la página. Si la historia sigue siendo la misma, lo que estaba a medias, a medias. */
  retomar(): void {
    const posicion = this.#cabezal.en(performance.now());
    this.#proyector.alMover(posicion);
    this.#aplicar(posicion);
  }

  /** La historia es otra: la página ya enseña `marca`, y no hay camino que recorrer hasta ella. */
  cortar(marca: number): void {
    this.#recoger({ conValores: false });
    this.#cabezal.fijar(marca);
    this.#pintada = marca;
    this.#proyector.alMover(marca);
  }

  parar(): void {
    if (this.#cuadro !== null) cancelAnimationFrame(this.#cuadro);
    this.#cuadro = null;
    this.#recoger();
  }

  #seguir(): void {
    this.#cuadro ??= requestAnimationFrame((ahora) => {
      this.#cuadro = null;
      const posicion = this.#cabezal.en(ahora);
      this.#proyectar(posicion);
      if (!this.#cabezal.quieto(ahora)) this.#seguir();
    });
  }

  #proyectar(posicion: number): void {
    const hasta = Math.ceil(posicion);
    if (hasta === posicion) {
      // En una marca justa no hay nada apartado: se ve lo que dibuja la vista. Se avisa después, con cada pieza quieta.
      this.#recoger();
      this.#pintar(hasta);
      this.#proyector.alMover(posicion);
      return;
    }
    this.#proyector.alMover(posicion);
    if (this.#abierta !== hasta) this.#abrir(hasta);
    this.#aplicar(posicion);
  }

  #aplicar(posicion: number): void {
    if (this.#abierta === null) return;
    // Al retomar, el cabezal puede haber salido ya de esta toma: se queda en su borde hasta la imagen siguiente.
    const t = Math.min(1, Math.max(0, 1 - (this.#abierta - posicion)));
    for (const toma of this.#tomas) toma.aplicar(t);
  }

  #abrir(hasta: number): void {
    this.#recoger();
    this.#pintar(hasta - 1);
    const antes = this.#proyector.lienzos().map(medir);
    this.#pintar(hasta);
    this.#abierta = hasta;
    this.#tomas = this.#proyector.lienzos().flatMap((lienzo, cual) => {
      const [previa, medida] = [antes[cual] ?? null, medir(lienzo)];
      return previa === null || medida === null
        ? []
        : [montarToma(lienzo, previa, medida, this.#proyector.viajes(hasta, cual))];
    });
  }

  #pintar(marca: number): void {
    if (this.#pintada === marca) return;
    this.#pintada = marca;
    this.#proyector.pintar(marca);
  }

  #recoger({ conValores } = { conValores: true }): void {
    if (conValores) this.soltar();
    for (const toma of this.#tomas) toma.recoger();
    this.#tomas = [];
    this.#abierta = null;
  }
}
