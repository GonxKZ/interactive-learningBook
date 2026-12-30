/**
 * Pone en marcha la caja que ya está dibujada en la página. Aquí solo está lo que el lector hace con las
 * manos: la sesión lleva la cuenta, la geometría dice dónde cae cada cosa y el lienzo pinta.
 */
import { cifra } from '#aplicacion/biblioteca/nombres.ts';
import { bitsDeFloat } from '#dominio/particulas/binario32.ts';
import { leerParticula } from '#dominio/particulas/bufer.ts';
import type { Particula } from '#dominio/particulas/modelo.ts';
import { camposDe, empiezaDondeSea, PRINCIPIOS } from '#dominio/particulas/memoria.ts';
import { esVersion, VERSIONES } from '#dominio/particulas/versiones.ts';
import {
  aLaCaja,
  aPantalla,
  bytesEnPantalla,
  direccionEn,
  planoDeLaCaja,
  planoDeLaMemoria,
  sitioDelRotulo,
  type PlanoDeLaCaja,
  type PlanoDeLaMemoria,
  type Punto,
  type Rectangulo,
} from './geometria.ts';
import { Lienzo } from './lienzo.ts';
import {
  PASOS_POR_VUELTA,
  Sesion,
  ULTIMO_PASO,
  type CampoReal,
  type Ocupante,
  type Seguida,
} from './sesion.ts';
import { lineasComoMucho, svgDeLaCaja, svgDeLaMemoria } from './svg.ts';
import {
  anuncioDe,
  bytesDe,
  corto,
  filasDeEmpujes,
  relatoDeLaHuella,
  relatoDeLaMemoria,
  relatoDelContagio,
  relatoDelEmpuje,
  relatoDelTrozo,
  relatoDelRechazo,
} from './textos.ts';
import { leerTinta, type Tinta } from './tinta.ts';

/** Lo que puede tardar en calcular pasos entre dos imágenes. Si no llega, la caja va más despacio. */
const MILISEGUNDOS_POR_IMAGEN = 9;
/**
 * Cada cuánto cambian los textos y los bits con la caja en marcha. Más deprisa no daría tiempo a leerlos, y
 * media tira parpadeando muchas veces por segundo puede hacer daño a quien tiene epilepsia fotosensible.
 */
const MILISEGUNDOS_ENTRE_TEXTOS = 400;
const MAXIMO_DE_PIXELES = 16_000_000;
/** Hasta dónde llega un dedo que quería tocar una partícula. */
const ALCANCE_DEL_DEDO = 24;
/** Lo que se mueve el puntero sin querer al pulsar. */
const TEMBLOR = 4;
/** Los milisegundos antes de soltar que cuentan para saber a qué velocidad iba la mano. */
const RECIENTE = 80;

const CAMPOS = ['x', 'y', 'vx', 'vy'] as const satisfies readonly CampoReal[];
const esCampo = (texto: string | undefined): texto is CampoReal => CAMPOS.some((campo) => campo === texto);

const entero = (texto: string | undefined, siNo: number): number => {
  const n = Number(texto);
  return texto !== undefined && Number.isInteger(n) ? n : siNo;
};

/** Lo que se lleva en la mano: la partícula, con los últimos sitios por los que ha pasado. */
interface EnLaMano {
  readonly puntero: number;
  readonly cual: number;
  readonly desde: Punto;
  readonly rastro: readonly { readonly t: number; readonly en: Punto }[];
  readonly movida: boolean;
}

/** La manivela girada a mano: el ángulo por el que va y los pasos que tenía la caja al cogerla. */
interface Girando {
  readonly puntero: number;
  readonly angulo: number;
  readonly girado: number;
  readonly paso: number;
}

class CajaDeParticulas extends HTMLElement {
  #sesion: Sesion | null = null;
  #lienzo: Lienzo | null = null;
  #tinta: Tinta | null = null;
  #plano: PlanoDeLaCaja | null = null;
  #memoria: { readonly plano: PlanoDeLaMemoria; readonly alLado: boolean } | null = null;
  #senalada: number | null = null;
  #enMarcha = false;
  #aLaVista = false;
  #imagen = 0;
  /** Los pasos que tocaba dar y todavía no se han dado, con decimales. */
  #deuda = 0;
  #antes = 0;
  #escrito = 0;
  #enLaMano: EnLaMano | null = null;
  #girando: Girando | null = null;
  readonly #quieto = matchMedia('(prefers-reduced-motion: reduce)');
  #alSalir: AbortController | null = null;

  connectedCallback(): void {
    const ctx = this.querySelector('canvas')?.getContext('2d') ?? null;
    if (ctx === null) return;
    this.#lienzo ??= new Lienzo(ctx);
    const alSalir = new AbortController();
    this.#alSalir = alSalir;

    // Se pinta mientras se vea uno de los dos dibujos. Se miran ellos, y no la caja entera, porque en un teléfono ocupa
    // varias páginas y un observador solo cuenta la primera: en la del dibujo no respondía a nada.
    const seVen = new Set<Element>();
    const cerca = new IntersectionObserver(
      (avisos) => {
        for (const { target, isIntersecting } of avisos) {
          if (isIntersecting) seVen.add(target);
          else seVen.delete(target);
        }
        this.#aLaVista = seVen.size > 0;
        this.#pedirImagen();
      },
      { rootMargin: '50%' },
    );
    for (const dibujo of this.querySelectorAll('.caja, .plano')) cerca.observe(dibujo);
    const tamano = new ResizeObserver(() => {
      this.#medir();
    });
    for (const parte of this.querySelectorAll('.escena, .caja, .plano')) tamano.observe(parte);
    const tema = new MutationObserver(() => {
      this.#cambiarDeTinta();
    });
    tema.observe(document.documentElement, { attributeFilter: ['data-tema'] });
    matchMedia('(prefers-color-scheme: dark)').addEventListener(
      'change',
      () => {
        this.#cambiarDeTinta();
      },
      { signal: alSalir.signal },
    );
    addEventListener(
      'beforeprint',
      () => {
        this.#estampar();
      },
      { signal: alSalir.signal },
    );
    alSalir.signal.addEventListener('abort', () => {
      cerca.disconnect();
      tamano.disconnect();
      tema.disconnect();
      cancelAnimationFrame(this.#imagen);
      this.#imagen = 0;
      this.#marcha(false);
    });
    // Este archivo llega cuando hay una caja cerca, y los pasos que trae dados se repiten ya.
    this.#empezar(alSalir.signal);
  }

  disconnectedCallback(): void {
    this.#alSalir?.abort();
  }

  #empezar(signal: AbortSignal): void {
    const { version = '', cuantas, semilla, pasos, seguida } = this.dataset;
    // Si el libro la ha cambiado de página, sigue donde estaba.
    this.#sesion ??= new Sesion({
      version: esVersion(version) ? version : 'P1',
      cuantas: entero(cuantas, 64),
      semilla: entero(semilla, 2026),
      pasos: entero(pasos, 0),
      seguida: seguida === undefined ? null : entero(seguida, 0),
    });
    this.dataset['viva'] = '';
    this.#medir();

    const caja = this.querySelector<HTMLElement>('.caja');
    if (caja !== null) this.#atenderCaja(caja, signal);
    const manivela = this.querySelector<HTMLElement>('.manivela');
    if (manivela !== null) this.#atenderManivela(manivela, signal);
    this.#atenderMemoria(signal);
    this.#atenderQuienes(signal);
    this.#atenderTiras(signal);
    this.addEventListener(
      'change',
      ({ target }) => {
        if (target instanceof HTMLInputElement) this.#elegir(target);
      },
      { signal },
    );
    // El libro pasa la página con las flechas y con el espacio. Las que mueven un mando no son para él.
    this.addEventListener(
      'keydown',
      (suceso) => {
        const { target, key } = suceso;
        const esMando = target instanceof HTMLInputElement || target instanceof HTMLButtonElement;
        const elige =
          target instanceof HTMLInputElement && target.type === 'radio' && key.startsWith('Arrow');
        if (elige || (esMando && (key === ' ' || key === 'Enter'))) suceso.stopPropagation();
      },
      { signal },
    );
    this.querySelector('.borrar')?.addEventListener(
      'click',
      () => {
        this.#sesion?.deshacerToques();
        this.#mostrar();
        caja?.focus({ preventScroll: true });
      },
      { signal },
    );
    this.#mostrar();
  }

  #elegir({ name, value }: HTMLInputElement): void {
    const sesion = this.#sesion;
    if (sesion === null) return;
    if (name === 'version' && esVersion(value)) this.#sesion = sesion.cambiarVersion(value);
    if (name === 'cuantas') this.#sesion = sesion.empezarDeNuevo({ cuantas: Number(value) });
    if (name === 'principio') {
      sesion.principio = PRINCIPIOS.find((byte) => byte === Number(value)) ?? sesion.principio;
    }
    this.#senalada = null;
    this.#medir();
    this.#mostrar();
  }

  // — La caja: elegir, coger, llevar y soltar ———————————————————————————————————————————————————

  #atenderCaja(caja: HTMLElement, signal: AbortSignal): void {
    /** El navegador manda una pulsación al soltar lo que se arrastraba, y esa no es para elegir otra. */
    let arrastrada = false;
    /** La que había debajo al pulsar. En marcha, al levantar el dedo ya hay otra en ese sitio. */
    let apuntada: number | null | undefined;
    // Con el dedo solo se lleva la que ya se sigue. Así, pasar la página desde encima de la caja no arrastra nada.
    caja.addEventListener(
      'touchstart',
      (suceso) => {
        const [dedo] = suceso.touches;
        const seguida = this.#dondeEstaLaSeguida();
        if (dedo === undefined || seguida === null || suceso.touches.length > 1) return;
        const [x, y] = this.#enElLienzo(dedo);
        if (Math.hypot(x - seguida[0], y - seguida[1]) <= ALCANCE_DEL_DEDO) suceso.preventDefault();
      },
      { signal, passive: false },
    );
    caja.addEventListener(
      'pointerdown',
      (suceso) => {
        if (suceso.button !== 0 || !suceso.isPrimary) return;
        arrastrada = false;
        const en = this.#enElLienzo(suceso);
        apuntada = this.#masCercana(en);
        const seguida = this.#dondeEstaLaSeguida();
        const encima =
          seguida !== null && Math.hypot(en[0] - seguida[0], en[1] - seguida[1]) <= ALCANCE_DEL_DEDO;
        const cual = encima && suceso.pointerType === 'touch' ? this.#sesion?.seguida : apuntada;
        if (cual === undefined || cual === null) return;
        if (suceso.pointerType === 'touch' && !encima) return;
        this.#sesion?.seguir(cual);
        // Lo que se coge es la partícula, y no la hoja del libro.
        suceso.stopPropagation();
        caja.setPointerCapture(suceso.pointerId);
        this.#enLaMano = {
          puntero: suceso.pointerId,
          cual,
          desde: en,
          rastro: [{ t: suceso.timeStamp, en }],
          movida: false,
        };
        this.#mostrar();
      },
      { signal },
    );
    caja.addEventListener(
      'click',
      (suceso) => {
        // Un toque con el dedo elige al levantarlo, cuando ya se sabe que no era para pasar la página.
        if (arrastrada) return;
        this.#sesion?.seguir(apuntada === undefined ? this.#masCercana(this.#enElLienzo(suceso)) : apuntada);
        apuntada = undefined;
        this.#mostrar();
      },
      { signal },
    );
    caja.addEventListener(
      'pointermove',
      (suceso) => {
        const mano = this.#enLaMano;
        const en = this.#enElLienzo(suceso);
        if (mano?.puntero !== suceso.pointerId) {
          caja.toggleAttribute('data-hay', this.#masCercana(en) !== null);
          return;
        }
        if (this.#sesion?.seguida !== mano.cual) {
          // Con el teclado o con otro dedo se ha elegido otra, y la de antes ya está suelta.
          this.#enLaMano = null;
          caja.removeAttribute('data-cogida');
          return;
        }
        const movida = mano.movida || Math.hypot(en[0] - mano.desde[0], en[1] - mano.desde[1]) > TEMBLOR;
        const reciente = mano.rastro.filter(({ t }) => suceso.timeStamp - t < RECIENTE);
        this.#enLaMano = { ...mano, movida, rastro: [...reciente, { t: suceso.timeStamp, en }] };
        if (!movida || this.#plano === null) return;
        caja.toggleAttribute('data-cogida', true);
        this.#sesion.coger(...aLaCaja(this.#plano, ...en));
        this.#mostrar();
      },
      { signal },
    );
    const soltar = (suceso: PointerEvent): void => {
      const mano = this.#enLaMano;
      if (mano?.puntero !== suceso.pointerId) return;
      this.#enLaMano = null;
      caja.removeAttribute('data-cogida');
      if (!mano.movida || this.#plano === null) return;
      arrastrada = true;
      // Si la mano se ha parado antes de soltar, no queda nada reciente y la deja quieta.
      const reciente = mano.rastro.filter(({ t }) => suceso.timeStamp - t < RECIENTE);
      const [primero] = reciente;
      const ultimo = reciente.at(-1);
      const segundos =
        primero === undefined || ultimo === undefined ? 0 : (suceso.timeStamp - primero.t) / 1000;
      if (primero === undefined || ultimo === undefined || segundos < 0.01) {
        this.#sesion?.soltar(0, 0);
      } else {
        const { escala } = this.#plano;
        const dx = (ultimo.en[0] - primero.en[0]) / escala;
        const dy = (primero.en[1] - ultimo.en[1]) / escala;
        this.#sesion?.soltar(dx / segundos, dy / segundos);
      }
      this.#mostrar();
    };
    caja.addEventListener('pointerup', soltar, { signal });
    caja.addEventListener('pointercancel', soltar, { signal });
    caja.addEventListener(
      'keydown',
      (suceso) => {
        if (suceso.ctrlKey || suceso.metaKey || suceso.altKey || !this.#tecla(suceso)) return;
        suceso.preventDefault();
        // La caja está dentro de un libro que pasa la página con las mismas flechas.
        suceso.stopPropagation();
      },
      { signal },
    );
  }

  #tecla({ key, shiftKey }: KeyboardEvent): boolean {
    const sesion = this.#sesion;
    if (sesion === null) return false;
    const direcciones: Readonly<Record<string, Punto>> = {
      ArrowUp: [0, 1],
      ArrowDown: [0, -1],
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
    };
    const hacia = direcciones[key];
    if (hacia !== undefined && shiftKey) this.#empujarConTeclas(sesion, hacia);
    else if (hacia !== undefined) sesion.seguir(vecinaHacia(sesion, hacia));
    else if (key === ' ') this.#darOParar();
    else if (key === '.') this.#irA(sesion.bufer.paso + 1);
    else if (key === ',') this.#irA(sesion.bufer.paso - 1);
    else if (key === 'Home') this.#irA(0);
    else if (key === 'Escape' && sesion.seguida !== null) sesion.seguir(null);
    else return false;
    this.#mostrar();
    this.#anunciar();
    return true;
  }

  /** Mayúsculas y una flecha mueven la que se sigue un octavo de celda, y la dejan parada. */
  #empujarConTeclas(sesion: Sesion, [dx, dy]: Punto): void {
    const examen = sesion.examinar();
    if (examen === null) return;
    sesion.coger(examen.particula.x + dx / 8, examen.particula.y + dy / 8);
    sesion.soltar(0, 0);
  }

  #anunciar(): void {
    const examen = this.#sesion?.examinar() ?? null;
    if (this.#enMarcha || this.#sesion === null) return;
    const { paso } = this.#sesion.bufer;
    this.#poner('.anuncio', examen === null ? `Paso ${cifra(paso)}` : anuncioDe(examen, paso));
  }

  #enElLienzo({ clientX, clientY }: { readonly clientX: number; readonly clientY: number }): Punto {
    const lienzo = this.querySelector('canvas')?.getBoundingClientRect();
    return [clientX - (lienzo?.left ?? 0), clientY - (lienzo?.top ?? 0)];
  }

  #dondeEstaLaSeguida(): Punto | null {
    const examen = this.#sesion?.examinar() ?? null;
    return examen === null || this.#plano === null
      ? null
      : aPantalla(this.#plano, examen.particula.x, examen.particula.y);
  }

  #masCercana(en: Punto): number | null {
    if (this.#sesion === null || this.#plano === null) return null;
    const { bufer } = this.#sesion;
    let elegida: number | null = null;
    let menos = Math.max(ALCANCE_DEL_DEDO, this.#plano.escala / 2);
    for (let i = 0; i < bufer.cuantas; i += 1) {
      const p = leerParticula(bufer, i);
      const [x, y] = aPantalla(this.#plano, p.x, p.y);
      const lejos = Math.hypot(x - en[0], y - en[1]);
      if (lejos >= menos) continue;
      menos = lejos;
      elegida = p.id;
    }
    return elegida;
  }

  // — La manivela ————————————————————————————————————————————————————————————————————————————————

  #atenderManivela(manivela: HTMLElement, signal: AbortSignal): void {
    let girada = false;
    const anguloDe = ({ clientX, clientY }: PointerEvent): number => {
      const { left, top, width, height } = manivela.getBoundingClientRect();
      return Math.atan2(clientY - top - height / 2, clientX - left - width / 2);
    };
    manivela.addEventListener(
      'pointerdown',
      (suceso) => {
        if (suceso.button !== 0 || this.#sesion === null) return;
        girada = false;
        suceso.stopPropagation();
        manivela.setPointerCapture(suceso.pointerId);
        const { paso } = this.#sesion.bufer;
        this.#girando = { puntero: suceso.pointerId, angulo: anguloDe(suceso), girado: 0, paso };
      },
      { signal },
    );
    manivela.addEventListener(
      'pointermove',
      (suceso) => {
        const antes = this.#girando;
        if (antes?.puntero !== suceso.pointerId) return;
        const angulo = anguloDe(suceso);
        // El camino corto: pasar por detrás del eje no puede contar como una vuelta entera al revés.
        const cambio = Math.atan2(Math.sin(angulo - antes.angulo), Math.cos(angulo - antes.angulo));
        const girado = antes.girado + cambio;
        this.#girando = { ...antes, angulo, girado };
        if (!girada && Math.abs(girado) < 0.12) return;
        if (!girada) this.#marcha(false);
        girada = true;
        this.#irA(antes.paso + Math.round((girado / (2 * Math.PI)) * PASOS_POR_VUELTA));
        this.#mostrar();
      },
      { signal },
    );
    const soltar = (): void => {
      this.#girando = null;
      this.#mostrar();
    };
    manivela.addEventListener('pointerup', soltar, { signal });
    manivela.addEventListener('pointercancel', soltar, { signal });
    manivela.addEventListener(
      'click',
      () => {
        if (girada) girada = false;
        else this.#darOParar();
      },
      { signal },
    );
    manivela.addEventListener(
      'keydown',
      (suceso) => {
        const paso = this.#sesion?.bufer.paso ?? 0;
        const destino = {
          ArrowRight: paso + 1,
          ArrowDown: paso + 1,
          ArrowLeft: paso - 1,
          ArrowUp: paso - 1,
          PageDown: paso + PASOS_POR_VUELTA,
          PageUp: paso - PASOS_POR_VUELTA,
          Home: 0,
        }[suceso.key];
        if (destino === undefined || suceso.ctrlKey || suceso.metaKey || suceso.altKey) return;
        suceso.preventDefault();
        suceso.stopPropagation();
        this.#irA(destino);
        this.#mostrar();
        this.#anunciar();
      },
      { signal },
    );
  }

  #darOParar(): void {
    if (this.#sesion === null) return;
    if (this.#quieto.matches) {
      // Quien prefiere que nada se mueva ve el final de la vuelta, sin el camino.
      const { paso } = this.#sesion.bufer;
      this.#irA(paso >= ULTIMO_PASO ? 0 : paso + PASOS_POR_VUELTA);
      this.#mostrar();
      this.#anunciar();
      return;
    }
    this.#marcha(!this.#enMarcha);
    this.#mostrar();
  }

  #marcha(enMarcha: boolean): void {
    this.#enMarcha = enMarcha;
    this.#deuda = 0;
    this.#antes = 0;
    this.toggleAttribute('data-en-marcha', enMarcha);
    this.querySelector('.manivela')?.setAttribute('aria-pressed', String(enMarcha));
  }

  #irA(paso: number): void {
    this.#marcha(false);
    this.#sesion?.irA(paso);
  }

  // — La memoria, las que empujan y los bits ————————————————————————————————————————————————————

  #atenderMemoria(signal: AbortSignal): void {
    const plano = this.querySelector<HTMLElement>('.plano');
    const que = (suceso: MouseEvent): Ocupante | null => {
      if (this.#sesion === null || this.#memoria === null) return null;
      const direccion = direccionEn(this.#memoria.plano, this.#enElLienzo(suceso));
      return direccion === null ? null : this.#sesion.quienOcupa(direccion);
    };
    plano?.addEventListener(
      'pointermove',
      (suceso) => {
        const ocupante = suceso.pointerType === 'touch' ? null : que(suceso);
        this.#rotularMemoria(plano, ocupante);
        this.#senalar(ocupante?.id ?? null);
      },
      { signal },
    );
    plano?.addEventListener(
      'pointerleave',
      () => {
        this.#rotularMemoria(plano, null);
        this.#senalar(null);
      },
      { signal },
    );
    plano?.addEventListener(
      'click',
      (suceso) => {
        const ocupante = que(suceso);
        if (ocupante === null) return;
        this.#sesion?.seguir(ocupante.id);
        this.#rotularMemoria(plano, ocupante);
        this.#mostrar();
      },
      { signal },
    );
  }

  /** Escribe junto al trozo señalado qué es y de quién. */
  #rotularMemoria(plano: HTMLElement, ocupante: Ocupante | null): void {
    const rotulo = plano.querySelector<HTMLElement>('.rotulo');
    if (rotulo === null) return;
    rotulo.hidden = ocupante === null;
    const [donde] =
      ocupante === null || this.#memoria === null
        ? []
        : bytesEnPantalla(this.#memoria.plano, ocupante.trozo.direccion, ocupante.trozo.bytes);
    if (ocupante === null || this.#memoria === null || donde === undefined) return;
    const { marco } = this.#memoria.plano;
    const x = (donde.x + donde.ancho - marco.x) / marco.ancho;
    const y = 1 - (donde.y - marco.y) / marco.alto;
    rotulo.style.setProperty('--x', String(x));
    rotulo.style.setProperty('--y', String(y));
    rotulo.toggleAttribute('data-a-la-izquierda', x > 0.6);
    rotulo.toggleAttribute('data-debajo', y > 0.9);
    rotulo.textContent = relatoDelTrozo(ocupante);
  }

  #atenderQuienes(signal: AbortSignal): void {
    const quienes = this.querySelector<HTMLElement>('.quienes');
    const senalar = ({ target }: Event): void => {
      const boton = target instanceof Element ? target.closest('li')?.querySelector('button') : null;
      this.#senalar(boton === null || boton === undefined ? null : Number(boton.value));
    };
    const dejar = (): void => {
      this.#senalar(null);
    };
    quienes?.addEventListener('pointerover', senalar, { signal });
    quienes?.addEventListener('focusin', senalar, { signal });
    quienes?.addEventListener('pointerleave', dejar, { signal });
    quienes?.addEventListener('focusout', dejar, { signal });
    quienes?.addEventListener(
      'click',
      ({ target }) => {
        if (!(target instanceof HTMLButtonElement)) return;
        this.#senalada = null;
        this.#sesion?.seguir(Number(target.value));
        this.#mostrar();
        this.#anunciar();
      },
      { signal },
    );
  }

  #senalar(id: number | null): void {
    if (id === this.#senalada) return;
    this.#senalada = id;
    this.#pedirImagen();
  }

  #atenderTiras(signal: AbortSignal): void {
    for (const numero of this.querySelectorAll<HTMLElement>('.numero')) {
      const { campo } = numero.dataset;
      const tira = numero.querySelector<HTMLElement>('.tira');
      if (tira === null || !esCampo(campo)) continue;
      const bits = [...tira.querySelectorAll('button')];
      tira.addEventListener(
        'click',
        ({ target }) => {
          if (!(target instanceof HTMLButtonElement)) return;
          this.#marcha(false);
          const rechazo = this.#sesion?.cambiarBit(campo, Number(target.value)) ?? null;
          this.#mostrar();
          this.#poner('.rechazo', rechazo === null ? '' : relatoDelRechazo(campo, rechazo.rechazado));
        },
        { signal },
      );
      tira.addEventListener(
        'keydown',
        (suceso) => {
          const aqui = bits.findIndex((bit) => bit === suceso.target);
          const a = {
            ArrowRight: aqui + 1,
            ArrowLeft: aqui - 1,
            ArrowDown: aqui + 8,
            ArrowUp: aqui - 8,
            Home: 0,
            End: 31,
          }[suceso.key];
          const destino = a === undefined ? undefined : bits[a];
          if (aqui === -1 || a === undefined) return;
          suceso.preventDefault();
          suceso.stopPropagation();
          if (destino === undefined) return;
          for (const bit of bits) bit.tabIndex = bit === destino ? 0 : -1;
          destino.focus();
        },
        { signal },
      );
    }
  }

  // — Lo que se ve ———————————————————————————————————————————————————————————————————————————————

  #cambiarDeTinta(): void {
    this.#tinta = null;
    this.#lienzo?.olvidar();
    this.#pedirImagen();
  }

  #medir(): void {
    const lienzo = this.querySelector('canvas');
    const caja = this.querySelector<HTMLElement>('.caja');
    const plano = this.querySelector<HTMLElement>('.plano');
    if (this.#sesion === null || lienzo === null || caja === null) return;
    const origen = lienzo.getBoundingClientRect();
    const marcoDe = (parte: HTMLElement): Rectangulo => {
      const { left, top, width, height } = parte.getBoundingClientRect();
      return { x: left - origen.left, y: top - origen.top, ancho: width, alto: height };
    };
    const marco = marcoDe(caja);
    if (marco.ancho === 0) return;
    this.#plano = planoDeLaCaja(marco, this.#sesion.bufer.lado);
    if (plano !== null) {
      const suyo = marcoDe(plano);
      this.#memoria = {
        plano: planoDeLaMemoria(suyo, lineasComoMucho(this.#sesion.cuantas)),
        alLado: suyo.x >= marco.x + marco.ancho,
      };
    }
    // Safari no dibuja nada en un lienzo de más de 16 millones de píxeles.
    const cabe = Math.sqrt(MAXIMO_DE_PIXELES / (origen.width * origen.height));
    this.#lienzo?.ajustar(origen.width, origen.height, Math.min(3, devicePixelRatio, cabe));
    // El navegador vacía el lienzo al cambiarlo de tamaño. Si se pinta en la imagen siguiente, parpadea.
    this.#pintar();
  }

  #pedirImagen(): void {
    if (this.#imagen !== 0 || !this.#aLaVista || this.#sesion === null) return;
    this.#imagen = requestAnimationFrame((ahora) => {
      this.#imagen = 0;
      if (this.#enMarcha) this.#avanzarHasta(ahora);
      this.#pintar();
      if (this.#enMarcha) {
        if (ahora - this.#escrito >= MILISEGUNDOS_ENTRE_TEXTOS) this.#escribir(ahora);
        this.#pedirImagen();
      }
    });
  }

  #avanzarHasta(ahora: number): void {
    const sesion = this.#sesion;
    if (sesion === null) return;
    // Después de una pausa larga (otra pestaña, la caja fuera de la vista) se sigue donde se quedó.
    const pasado = this.#antes === 0 ? 0 : Math.min(50, ahora - this.#antes);
    this.#antes = ahora;
    this.#deuda += (pasado / 1000) * PASOS_POR_VUELTA;
    const limite = performance.now() + MILISEGUNDOS_POR_IMAGEN;
    while (this.#deuda >= 1) {
      if (sesion.bufer.paso >= ULTIMO_PASO) sesion.irA(0);
      sesion.avanzar();
      this.#deuda -= 1;
      if (performance.now() > limite) this.#deuda = 0;
    }
  }

  /** Lo pinta todo y lo escribe todo: para cuando el lector acaba de hacer algo. */
  #mostrar(): void {
    this.#escribir(performance.now());
    this.#pedirImagen();
  }

  #pintar(): void {
    const sesion = this.#sesion;
    const caja = this.querySelector<HTMLElement>('.caja');
    if (sesion === null || this.#lienzo === null || this.#plano === null || caja === null) return;
    this.#tinta ??= leerTinta(this);
    const seguida = sesion.examinar();
    this.#lienzo.pintar({
      sesion,
      seguida,
      contagio: sesion.contagio(),
      senalada: this.#senalada,
      capas: this.#capas(),
      caja: this.#plano,
      memoria: this.#memoria,
      tinta: this.#tinta,
    });
    this.style.setProperty('--giro', `${sesion.bufer.paso / PASOS_POR_VUELTA}turn`);
    this.#colocarRotulo(caja, seguida, sesion.bufer.lado);
  }

  #capas(): { readonly vecinas: boolean; readonly orden: boolean } {
    const puesta = (capa: string): boolean =>
      this.querySelector<HTMLInputElement>(`input[name="capa"][value="${capa}"]`)?.checked ?? false;
    return { vecinas: puesta('vecinas'), orden: puesta('orden') };
  }

  #colocarRotulo(caja: HTMLElement, seguida: Seguida | null, lado: number): void {
    const rotulo = caja.querySelector<HTMLElement>('.rotulo');
    if (rotulo === null) return;
    rotulo.hidden = seguida === null;
    if (seguida === null) return;
    const { id, x, y } = seguida.particula;
    rotulo.style.setProperty('--x', String(x / lado));
    rotulo.style.setProperty('--y', String(y / lado));
    const { aLaIzquierda, debajo } = sitioDelRotulo(x, y, lado);
    rotulo.toggleAttribute('data-a-la-izquierda', aLaIzquierda);
    rotulo.toggleAttribute('data-debajo', debajo);
    this.#poner('.rotulo .cual', cifra(id));
  }

  /** Solo toca la página si el texto cambia. */
  #poner(donde: string, texto: string): void {
    const parte = this.querySelector(donde);
    if (parte !== null && parte.textContent !== texto) parte.textContent = texto;
  }

  #esconder(donde: string, escondido: boolean): void {
    this.querySelector(donde)?.toggleAttribute('hidden', escondido);
  }

  #escribir(ahora: number): void {
    const sesion = this.#sesion;
    if (sesion === null) return;
    this.#escrito = ahora;
    const examen = sesion.examinar();
    const contagio = sesion.contagio();
    const { nombre, cambio } = VERSIONES[sesion.version];
    this.#poner('.paso output', cifra(sesion.bufer.paso));
    this.#poner('.cambio em', nombre);
    this.#poner('.cambio span', cambio);
    this.#poner('.lectura', relatoDeLaMemoria(sesion, examen));
    const campos = camposDe(VERSIONES[sesion.version].disposicion);
    for (const muestra of this.querySelectorAll<HTMLElement>('.campos span')) {
      muestra.hidden = !campos.some((campo) => campo === muestra.dataset['campo']);
    }
    this.#poner('.contagio', contagio === null ? '' : relatoDelContagio(sesion, contagio));
    this.#poner('.rechazo', '');
    this.#esconder('.contagio', contagio === null);
    this.#esconder('.borrar', contagio === null);
    this.#esconder('.causas', examen === null);
    this.#esconder('.numeros', examen === null);
    this.#marcarElegidas(sesion);
    if (examen !== null) this.#escribirSeguida(examen);
    // La huella de diez mil partículas tarda. Mientras algo se mueve, se deja en blanco.
    const seMueve = this.#enMarcha || this.#girando !== null || this.#enLaMano?.movida === true;
    this.querySelector('.huella')?.toggleAttribute('data-en-blanco', seMueve);
    if (seMueve || this.querySelector('.huella') === null) return;
    this.#poner('.huella code', sesion.huella());
    this.#poner('.huella span', relatoDeLaHuella(sesion));
  }

  /** P0 no admite más de 1024: si la caja ha bajado sola, la cantidad marcada tiene que bajar con ella. */
  #marcarElegidas(sesion: Sesion): void {
    for (const opcion of this.querySelectorAll<HTMLInputElement>('input[name="cuantas"]')) {
      opcion.checked = Number(opcion.value) === sesion.cuantas;
    }
    // Desde P3 se pide que el array empiece en una línea, y las otras tres opciones no se pueden elegir.
    const dondeSea = empiezaDondeSea(sesion.memoria.disposicion);
    for (const opcion of this.querySelectorAll<HTMLInputElement>('input[name="principio"]')) {
      opcion.checked = Number(opcion.value) === (dondeSea ? sesion.principio : 0);
      opcion.disabled = !dondeSea && opcion.value !== '0';
    }
    this.querySelector('.caja')?.setAttribute(
      'aria-label',
      `Caja con ${cifra(sesion.cuantas)} ${sesion.cuantas === 1 ? 'partícula' : 'partículas'}`,
    );
  }

  #escribirSeguida(examen: Seguida): void {
    this.#poner('.empuje', relatoDelEmpuje(examen));
    const filas = filasDeEmpujes(examen);
    for (const [k, linea] of [...this.querySelectorAll('.quienes li')].entries()) {
      const fila = filas[k];
      linea.toggleAttribute('hidden', fila === undefined);
      const boton = linea.querySelector('button');
      const texto = linea.querySelector('span');
      if (fila === undefined || boton === null || texto === null) continue;
      boton.value = String(fila.id);
      boton.textContent = `la ${cifra(fila.id)}`;
      texto.textContent = fila.texto;
    }
    for (const numero of this.querySelectorAll<HTMLElement>('.numero')) {
      const { campo } = numero.dataset;
      if (esCampo(campo)) escribirNumero(numero, campo, examen);
    }
  }

  /** En papel no sale el lienzo, sino la estampa. Antes de imprimir se pone al día. */
  #estampar(): void {
    const sesion = this.#sesion;
    if (sesion === null) return;
    const examen = sesion.examinar();
    const estampa = this.querySelector('.estampa');
    const plano = this.querySelector('.plano .estampa-de-la-memoria');
    if (estampa !== null) estampa.innerHTML = svgDeLaCaja(sesion, examen, this.#capas());
    if (plano !== null) plano.innerHTML = svgDeLaMemoria(sesion, examen, this.#capas());
    this.#escribir(performance.now());
  }
}

function escribirNumero(numero: HTMLElement, campo: CampoReal, examen: Seguida): void {
  const valor = numero.querySelector('output');
  if (valor !== null) valor.textContent = corto(examen.particula[campo]);
  const bits = bitsDeFloat(examen.particula[campo]);
  for (const agujero of numero.querySelectorAll<HTMLButtonElement>('.ocho button')) {
    agujero.setAttribute('aria-pressed', String(((bits >>> Number(agujero.value)) & 1) === 1));
  }
  const bytes = bytesDe(examen, campo);
  for (const [k, donde] of [...numero.querySelectorAll('.donde')].entries()) {
    const byte = bytes[k];
    const hexadecimal = donde.querySelector('code');
    const direccion = donde.querySelector('span');
    if (byte === undefined || hexadecimal === null || direccion === null) continue;
    hexadecimal.textContent = byte.hexadecimal;
    direccion.textContent = cifra(byte.direccion);
  }
}

/**
 * La más cercana hacia un lado. Una que está de través cuenta como si estuviera más lejos, para que la flecha
 * de la derecha no lleve a una que está casi encima. Si no hay ninguna, se queda en la que está.
 */
function vecinaHacia({ bufer, seguida }: Sesion, [dx, dy]: Punto): number {
  const todas = Array.from({ length: bufer.cuantas }, (_, i) => leerParticula(bufer, i));
  const centro = { x: bufer.lado / 2, y: bufer.lado / 2 };
  const desde = todas.find(({ id }) => id === seguida) ?? centro;
  let elegida: Particula | null = null;
  let menos = Infinity;
  for (const p of todas) {
    const avance = (p.x - desde.x) * dx + (p.y - desde.y) * dy;
    const traves = Math.abs((p.x - desde.x) * dy) + Math.abs((p.y - desde.y) * dx);
    if (p.id === seguida || avance <= 0 || avance + 2.5 * traves >= menos) continue;
    menos = avance + 2.5 * traves;
    elegida = p;
  }
  return elegida?.id ?? seguida ?? 0;
}

if (customElements.get('caja-de-particulas') === undefined) {
  customElements.define('caja-de-particulas', CajaDeParticulas);
}
