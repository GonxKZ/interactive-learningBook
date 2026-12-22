/** Una cronología que se despliega al llegar a su página: sus filas son los paños de una tira de papel. */
import { crearResorte, duracion, evaluar } from '#dominio/fisica/resorte.ts';
import { prefiereMenosMovimiento } from '#ui/movimiento/movil.ts';
import { desplegar } from '../papel/acordeon.ts';

const DESPLIEGUE = crearResorte(0.75, 0.12);
const PARTIDA = { distancia: 1, velocidad: 0 };
const IMAGENES = 48;
const DISTANCIA = 1400;

class Cronologia extends HTMLElement {
  #lista = false;
  #vigia: IntersectionObserver | null = null;

  connectedCallback(): void {
    if (this.#lista || prefiereMenosMovimiento()) return;
    this.#lista = true;
    // Lo que ya está a la vista al abrir la página se queda como está: solo se despliega al llegar a ello.
    let primera = true;
    this.#vigia = new IntersectionObserver(([vista]) => {
      const llega = vista?.isIntersecting ?? false;
      if (llega) this.#vigia?.disconnect();
      if (llega && !primera) this.#desplegar();
      primera = false;
    });
    this.#vigia.observe(this);
  }

  disconnectedCallback(): void {
    this.#vigia?.disconnect();
  }

  #desplegar(): void {
    const filas = [...this.querySelectorAll<HTMLElement>('.ed-crono-fila')];
    // Si la tira se parte entre dos páginas, cada parte se despliega por su cuenta.
    const partes = Map.groupBy(filas, (fila) => Math.round(fila.getBoundingClientRect().left));
    const segundos = duracion(DESPLIEGUE, PARTIDA, 0.004);
    const cuantas = Math.ceil(segundos * IMAGENES);
    for (const parte of partes.values()) {
      const altos = parte.map(({ offsetHeight }) => offsetHeight);
      const imagenes = Array.from({ length: cuantas + 1 }, (_, i) => {
        const queda = i === cuantas ? 0 : evaluar(DESPLIEGUE, PARTIDA, (i / cuantas) * segundos).distancia;
        return desplegar(altos, 88 * queda);
      });
      parte.forEach((fila, i) => {
        const pasos = imagenes.map((panos): Keyframe => {
          const { y = 0, z = 0, giro = 0, luz = 1 } = panos[i] ?? {};
          return {
            transform: `perspective(${DISTANCIA}px) translate3d(0, ${y.toFixed(2)}px, ${z.toFixed(2)}px) rotateX(${giro.toFixed(2)}deg)`,
            filter: `brightness(${luz.toFixed(3)})`,
          };
        });
        fila.animate(pasos, { duration: segundos * 1000 });
      });
    }
  }
}

if (customElements.get('ed-cronologia') === undefined) customElements.define('ed-cronologia', Cronologia);
