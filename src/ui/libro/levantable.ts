/**
 * Lo que pasa al tocar una ilustración.
 *
 * El motor y el montaje se piden la primera vez que hacen falta. Hasta que el motor ha pintado su primera imagen,
 * que es la estampa, manda la estampa: no hay ningún instante en blanco ni con los dos dibujos a la vez.
 */
import { acercar, mandosEn, paradaCercana, piezaPresentada } from '#dominio/libro/avance.ts';
import type { Marcha } from '#dominio/libro/avance.ts';
import type { Montaje } from '#dominio/montaje/montaje.ts';
import type { Escena } from '#ui/motor/motor.ts';
import { prefiereMenosMovimiento } from '#ui/movimiento/movil.ts';

const MONTAJES = import.meta.glob<Record<string, Montaje>>('/contenido/montajes/*.ts');
/** Píxeles que hay que mover el dedo para que sea girar y no tocar. */
const ARRASTRE = 6;
const GRADOS_POR_PIXEL = 0.32;

/** Lo que gira al levantarse, para que se note que tiene cuerpo. */
const GIRO = { gira: 7, sube: -3 };

class Levantable {
  private readonly plancha: HTMLElement;
  private readonly tocar: HTMLButtonElement;
  private readonly regla: HTMLInputElement;
  private readonly mando: HTMLElement;
  private readonly fichas: readonly HTMLElement[];
  private readonly piezas: readonly string[];
  private readonly hilo: SVGSVGElement;
  private escena: Escena | null = null;
  private marcha: Marcha = { avance: 0, velocidad: 0 };
  private destino = 0;
  private giro = { gira: 0, sube: 0 };
  private antes = 0;
  private cuadro = 0;
  private presente = -1;

  constructor(private readonly figura: HTMLElement) {
    this.plancha = pedir(figura, '.plancha', HTMLElement);
    this.tocar = pedir(figura, '.tocar', HTMLButtonElement);
    this.regla = pedir(figura, '.mando input', HTMLInputElement);
    this.mando = pedir(figura, '.mando', HTMLElement);
    this.fichas = [...figura.querySelectorAll<HTMLElement>('.piezas li')];
    this.piezas = (figura.dataset['piezas'] ?? '').split(' ');
    this.hilo = crearHilo();
    figura.append(this.hilo);
    figura.dataset['viva'] = '';
    this.tocar.hidden = false;
    this.mando.hidden = false;
    this.regla.style.setProperty('--paradas', String(this.piezas.length));
    this.presentar(0);

    this.tocar.addEventListener('pointerenter', () => void this.preparar(), { once: true });
    this.tocar.addEventListener('focus', () => void this.preparar(), { once: true });
    this.alTocar();
    this.regla.addEventListener('input', () => {
      this.destino = Number(this.regla.value);
      void this.mover();
    });
    this.regla.addEventListener('change', () =>
      this.ir(paradaCercana(Number(this.regla.value), this.cuantas)),
    );
    this.regla.addEventListener('keydown', (suceso) => {
      const paso = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 }[suceso.key];
      if (paso === undefined) return;
      suceso.preventDefault();
      this.ir(this.destino + paso);
    });
    this.mando.addEventListener('click', ({ target }) => {
      const va =
        target instanceof Element ? target.closest<HTMLElement>('[data-va]')?.dataset['va'] : undefined;
      if (va === 'atras') this.ir(this.destino - 1);
      else if (va === 'adelante') this.ir(Math.max(2, this.destino + 1));
      else if (va === 'papel') this.ir(0);
    });
    figura.addEventListener('keydown', ({ key }) => {
      if (key === 'Escape') this.ir(0);
    });
  }

  private get cuantas(): number {
    return this.piezas.length - 1;
  }

  /** Va a una parada: 0, el papel; 1, levantado; de 2 en adelante, cada pieza. */
  ir(parada: number): void {
    this.destino = paradaCercana(parada, this.cuantas);
    if (prefiereMenosMovimiento()) this.marcha = { avance: this.destino, velocidad: 0 };
    void this.mover();
  }

  irA(pieza: string): void {
    const puesto = this.piezas.indexOf(pieza);
    if (puesto >= 0) this.ir(puesto + 1);
  }

  /** Enciende una pieza sin moverla, desde el texto. */
  senalar(pieza: string | null): void {
    for (const grupo of this.plancha.querySelectorAll<SVGGElement>('.estampa g[data-pieza]')) {
      grupo.toggleAttribute('data-encendida', grupo.dataset['pieza'] === pieza);
    }
    const suya = this.piezas[this.presente];
    this.escena?.destacar(pieza !== null ? [pieza] : this.presente > 0 && suya !== undefined ? [suya] : []);
  }

  private async preparar(): Promise<Escena | null> {
    if (this.escena !== null) return this.escena;
    const nombre = this.figura.dataset['montaje'] ?? '';
    const [{ abrirMotor }, modulo] = await Promise.all([
      import('#ui/motor/motor.ts'),
      MONTAJES[`/contenido/montajes/${nombre}.ts`]?.(),
    ]);
    const montaje = modulo?.[nombre];
    // Mientras llegaba, otra llamada puede haberlo montado.
    if (this.escena !== null || montaje === undefined) return this.escena;
    const escena = abrirMotor()?.montar(this.plancha, montaje, { margen: 0.45 }) ?? null;
    if (escena === null) return null;
    this.escena = escena;
    escena.fijar(mandosEn(0, this.cuantas));
    escena.alPintar = () => {
      this.figura.dataset['levantada'] = '';
      this.tenderHilo();
    };
    return escena;
  }

  private async mover(): Promise<void> {
    const escena = await this.preparar();
    if (escena === null) {
      // Sin WebGL las piezas se presentan igual, sobre la estampa.
      this.marcha = { avance: this.destino, velocidad: 0 };
      this.poner();
      return;
    }
    if (this.cuadro !== 0) return;
    this.antes = performance.now();
    this.cuadro = requestAnimationFrame(this.paso);
  }

  private readonly paso = (ahora: number): void => {
    this.marcha = acercar(this.marcha, this.destino, Math.min(50, Math.max(1, ahora - this.antes)));
    this.antes = ahora;
    this.poner();
    const quieto = this.marcha.avance === this.destino;
    this.cuadro = quieto ? 0 : requestAnimationFrame(this.paso);
    if (quieto && this.destino === 0) this.posar();
  };

  private poner(): void {
    const { avance } = this.marcha;
    const mandos = mandosEn(avance, this.cuantas);
    const { gira, sube } = this.giro;
    this.escena?.fijar({
      ...mandos,
      gira: (GIRO.gira + gira) * mandos.levanta,
      sube: (GIRO.sube + sube) * mandos.levanta,
    });
    this.figura.toggleAttribute('data-abierta', avance > 0 || this.destino > 0);
    this.presentar(avance >= 1 ? piezaPresentada(avance, this.cuantas) + 1 : 0);
    if (document.activeElement !== this.regla || !this.regla.matches(':active'))
      this.regla.value = String(avance);
  }

  private posar(): void {
    this.escena?.retirar();
    this.escena = null;
    this.giro = { gira: 0, sube: 0 };
    delete this.figura.dataset['levantada'];
    this.hilo.toggleAttribute('data-tendido', false);
    this.hilo.replaceChildren();
  }

  private presentar(cual: number): void {
    if (cual === this.presente) return;
    this.presente = cual;
    this.fichas.forEach((ficha, i) => ficha.toggleAttribute('data-presente', i === cual));
    const [atras, adelante, papel] = ['atras', 'adelante', 'papel'].map((va) =>
      pedir(this.mando, `[data-va=${va}]`, HTMLButtonElement),
    );
    if (atras !== undefined) atras.disabled = this.destino <= 0;
    if (adelante !== undefined) adelante.disabled = this.destino > this.cuantas;
    if (papel !== undefined) papel.disabled = this.destino <= 0;
    const pieza = this.piezas[cual];
    this.regla.setAttribute(
      'aria-valuetext',
      this.fichas[cual]?.querySelector('.nombre')?.firstChild?.textContent.trim() ?? '',
    );
    for (const palabra of document.querySelectorAll<HTMLElement>('[data-senala]')) {
      palabra.toggleAttribute('data-encendida', cual > 0 && palabra.dataset['senala'] === pieza);
    }
    this.senalar(null);
  }

  /** El hilo baja recto desde la pieza y dobla una vez, para llegar al nombre sin cruzar el dibujo en diagonal. */
  private tenderHilo(): void {
    const pieza = this.piezas[this.presente];
    const ancla = this.presente > 0 && pieza !== undefined ? (this.escena?.anclaDe(pieza) ?? null) : null;
    const nombre = this.fichas[this.presente]?.querySelector('.nombre');
    if (ancla === null || nombre === null || nombre === undefined) {
      this.hilo.replaceChildren();
      return;
    }
    const marco = this.figura.getBoundingClientRect();
    const suyo = nombre.getBoundingClientRect();
    const [x, y] = [ancla.x - marco.left, ancla.y - marco.top];
    const [nx, ny] = [suyo.left - marco.left + 1, suyo.top - marco.top - 6];
    const codo = ny - 10;
    const d = `M${x} ${y}V${codo}H${nx}V${ny}`;
    this.hilo.innerHTML = `<path class="halo" d="${d}"/><path class="trazo" d="${d}"/><circle cx="${x}" cy="${y}" r="4.5"/>`;
  }

  private alTocar(): void {
    let desde: { x: number; y: number; gira: number; sube: number } | null = null;
    let girando = false;
    this.tocar.addEventListener('pointerdown', ({ clientX, clientY, pointerId }) => {
      desde = { x: clientX, y: clientY, ...this.giro };
      girando = false;
      this.tocar.setPointerCapture(pointerId);
    });
    this.tocar.addEventListener('pointermove', ({ clientX, clientY }) => {
      if (desde === null) {
        if (this.marcha.avance >= 1)
          this.tocar.style.cursor = this.escena?.piezaEn(clientX, clientY) ? 'pointer' : '';
        return;
      }
      const [dx, dy] = [clientX - desde.x, clientY - desde.y];
      if (!girando && (this.marcha.avance === 0 || Math.hypot(dx, dy) < ARRASTRE)) return;
      girando = true;
      this.figura.dataset['girando'] = '';
      this.giro = {
        gira: desde.gira + dx * GRADOS_POR_PIXEL,
        sube: Math.min(38, Math.max(-34, desde.sube + dy * GRADOS_POR_PIXEL)),
      };
      this.poner();
    });
    const soltar = (): void => {
      desde = null;
      delete this.figura.dataset['girando'];
    };
    this.tocar.addEventListener('pointerup', soltar);
    this.tocar.addEventListener('pointercancel', soltar);
    this.tocar.addEventListener('click', ({ clientX, clientY, detail }) => {
      if (girando) return;
      if (this.destino === 0) {
        this.ir(1);
        return;
      }
      const hallada = detail === 0 ? null : (this.escena?.piezaEn(clientX, clientY)?.pieza ?? null);
      if (hallada !== null && this.piezas.includes(hallada)) this.irA(hallada);
      else this.ir(this.destino > this.cuantas ? 0 : this.destino + 1);
    });
  }
}

function pedir<Clase extends Element>(donde: ParentNode, selector: string, clase: new () => Clase): Clase {
  const hallado = donde.querySelector(selector);
  if (hallado instanceof clase) return hallado;
  throw new Error(`Falta «${selector}» en la ilustración`);
}

function crearHilo(): SVGSVGElement {
  const hilo = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  hilo.setAttribute('class', 'hilo');
  hilo.setAttribute('aria-hidden', 'true');
  return hilo;
}

export function prepararLevantables(): void {
  for (const figura of document.querySelectorAll<HTMLElement>('.levantable:not([data-viva])')) {
    const lamina = new Levantable(figura);
    const pagina = figura.closest('[data-pagina]') ?? document.body;
    for (const palabra of pagina.querySelectorAll<HTMLElement>('[data-senala]')) {
      const pieza = palabra.dataset['senala'] ?? '';
      palabra.addEventListener('pointerenter', () => lamina.senalar(pieza));
      palabra.addEventListener('pointerleave', () => lamina.senalar(null));
      palabra.addEventListener('focus', () => lamina.senalar(pieza));
      palabra.addEventListener('blur', () => lamina.senalar(null));
      palabra.addEventListener('click', () => lamina.irA(pieza));
    }
  }
}
