/**
 * `<Ecuacion>` en marcha. Tocar un símbolo lo enciende en todas partes y dice qué es; tirar de él, en la fórmula o
 * en su tira, cambia su valor. Las curvas de los demás se mueven, porque ahora parten de otro sitio.
 */
import type { Ecuacion, Simbolo } from '#dominio/explicaciones/ecuacion.ts';
import {
  alturaDe,
  escalaDe,
  inicialesDe,
  perfilesDe,
  rayasDeAltura,
} from '#dominio/explicaciones/formula/perfil.ts';
import type { Valores } from '#dominio/explicaciones/formula/perfil.ts';
import {
  pasoDe,
  saltoLargo,
  sitioDe,
  valorAlTirar,
  valorDe,
} from '#dominio/explicaciones/formula/recorrido.ts';
import {
  conUnidad,
  curvaDe,
  deUnaPuntaAOtra,
  enFormula,
  junto,
  loQueDiceUnaRaya,
  partible,
  rayasEnElDibujo,
  valorConUnidad,
} from './dibujo.ts';

const RESULTADO = 'resultado';
/** Los píxeles que hay que tirar de un símbolo de la fórmula para llevarlo de una punta a la otra. */
const TIRON = 320;

/** Lo que ha hecho el dedo mientras llegaba este módulo. */
export interface TironPendiente {
  readonly empieza: PointerEvent;
  readonly sigue: PointerEvent | null;
  readonly acaba: boolean;
}

interface Tiron {
  readonly simbolo: Simbolo;
  /** En qué parte de la tira está el valor cuando el dedo está en esos píxeles. */
  readonly parteEn: (x: number) => number;
  /** Lo que mide el dedo, en partes de la tira. */
  readonly dedo: number;
}

export function montar(figura: HTMLElement, ecuacion: Ecuacion, pendiente: TironPendiente | null): void {
  let valores: Valores = inicialesDe(ecuacion);
  const simbolos = new Map(ecuacion.simbolos.map((simbolo) => [simbolo.id, simbolo]));
  const mandos = new Map(
    [...figura.querySelectorAll<HTMLInputElement>('input[data-mando]')].map((mando) => [
      mando.dataset['mando'] ?? '',
      mando,
    ]),
  );

  const encender = (id: string | null) => {
    // Los rótulos se vuelven a escribir cuando cambia el ancho: se buscan cada vez.
    for (const pieza of figura.querySelectorAll<HTMLElement>('[data-simbolo], [data-vale], [data-de]')) {
      const { simbolo, vale, de } = pieza.dataset;
      pieza.toggleAttribute('data-luz', id !== null && (simbolo ?? vale ?? de) === id);
    }
  };
  const escribir = (donde: ParentNode, que: string, texto: string) => {
    for (const hueco of donde.querySelectorAll(que))
      if (hueco.textContent !== texto) hueco.textContent = texto;
  };

  const pintar = () => {
    const resultado = ecuacion.calcular(valores);
    const perfiles = perfilesDe(ecuacion, valores);
    const escala = escalaDe(perfiles, ecuacion.resultado);
    const rayas = rayasDeAltura(escala);
    const altura = `${100 * (alturaDe(escala, resultado) ?? 0)}%`;
    const { unidad } = ecuacion.resultado;
    ecuacion.simbolos.forEach((simbolo, lugar) => {
      const { id, inicial } = simbolo;
      const valor = valores[id] ?? inicial;
      escribir(figura, `[data-vale="${id}"] .ec-vale`, enFormula(valor, simbolo, ecuacion));
      const perfil = perfiles[lugar];
      const mando = mandos.get(id);
      const tira = mando?.closest<HTMLElement>('.ec-tira');
      if (perfil === undefined || mando === undefined || !tira) return;
      const { linea, relleno } = curvaDe(perfil, escala);
      tira.querySelector('[data-curva]')?.setAttribute('d', linea);
      tira.querySelector('[data-relleno]')?.setAttribute('d', relleno);
      tira.querySelector('[data-alturas]')?.setAttribute('d', rayasEnElDibujo(rayas));
      const regla = mando.parentElement;
      regla?.style.setProperty('--sitio', `${100 * sitioDe(simbolo, valor)}%`);
      regla?.style.setProperty('--altura', altura);
      mando.value = String(pasoDe(simbolo, valor));
      mando.setAttribute('aria-valuetext', valorConUnidad(valor, simbolo));
      escribir(tira, '[data-valor]', partible(valorConUnidad(valor, simbolo)));
      escribir(tira, '[data-alcance]', deUnaPuntaAOtra(perfil, unidad));
    });
    escribir(figura, `[data-vale="${RESULTADO}"] .ec-vale`, conUnidad(resultado, unidad));
    escribir(figura, '[data-salida]', junto(resultado, unidad));
    if (rayas !== null) escribir(figura, '[data-raya]', loQueDiceUnaRaya(rayas));
  };

  const poner = (id: string, valor: number) => {
    if (valor === valores[id]) return;
    valores = { ...valores, [id]: valor };
    pintar();
  };

  const simboloEn = (objetivo: EventTarget | null): string | null =>
    objetivo instanceof Element
      ? (objetivo.closest<HTMLElement>('[data-simbolo]')?.dataset['simbolo'] ??
        objetivo.closest<HTMLElement>('[data-vale]')?.dataset['vale'] ??
        null)
      : null;

  // — Señalar ————————————————————————————————————————————————————————————————
  /** El que se queda encendido al apartar el ratón: el último que se tocó o el que tiene el foco. */
  let tocado: string | null = null;
  figura.addEventListener('pointerover', (evento) => encender(simboloEn(evento.target) ?? tocado));
  figura.addEventListener('pointerleave', () => encender(tocado));
  figura.addEventListener('focusin', (evento) => {
    tocado = simboloEn(evento.target);
    encender(tocado);
  });
  figura.addEventListener('focusout', (evento) => {
    if (evento.relatedTarget !== null && simboloEn(evento.relatedTarget) !== null) return;
    tocado = null;
    encender(null);
  });

  // — Con el teclado, de paso en paso ————————————————————————————————————————————
  for (const [id, mando] of mandos) {
    const simbolo = simbolos.get(id);
    if (simbolo === undefined) continue;
    mando.addEventListener('input', () => poner(id, valorDe(simbolo, Number(mando.value))));
    mando.addEventListener('keydown', (evento) => {
      if (evento.key !== 'PageUp' && evento.key !== 'PageDown') return;
      evento.preventDefault();
      poner(id, saltoLargo(simbolo, valores[id] ?? simbolo.inicial, evento.key === 'PageUp' ? 1 : -1));
    });
  }

  // — Tirar, de la fórmula o de la tira ————————————————————————————————————————————
  let tiron: Tiron | null = null;
  const cogido = (): boolean => tiron !== null;
  const seguir = ({ clientX }: PointerEvent) => {
    if (tiron === null) return;
    const { simbolo, parteEn, dedo } = tiron;
    poner(simbolo.id, valorAlTirar(simbolo, Math.min(1, Math.max(0, parteEn(clientX))), dedo));
  };
  const empezar = (evento: PointerEvent) => {
    const { target, clientX, button } = evento;
    if (!(target instanceof Element) || button !== 0) return;
    const regla = target.closest<HTMLElement>('.ec-regla');
    if (regla === null && target.closest('[data-lamina]') === null) return;
    const id = simboloEn(target);
    tocado = id;
    encender(id);
    const simbolo = simbolos.get(id ?? '');
    const mando = mandos.get(id ?? '');
    if (simbolo === undefined || mando === undefined) return;
    evento.preventDefault();
    if (regla === null) {
      const desde = sitioDe(simbolo, valores[simbolo.id] ?? simbolo.inicial);
      tiron = { simbolo, parteEn: (x) => desde + (x - clientX) / TIRON, dedo: 1 / TIRON };
      return;
    }
    const { left, width } = regla.getBoundingClientRect();
    tiron = { simbolo, parteEn: (x) => (x - left) / width, dedo: 1 / width };
    mando.focus({ preventScroll: true });
    seguir(evento);
  };
  const soltar = () => {
    tiron = null;
  };
  figura.addEventListener('pointerdown', (evento) => {
    empezar(evento);
    if (cogido()) figura.setPointerCapture(evento.pointerId);
  });
  figura.addEventListener('pointermove', seguir);
  figura.addEventListener('pointerup', soltar);
  figura.addEventListener('pointercancel', soltar);

  // — Lo que ha pasado mientras llegaba este módulo —————————————————————————————————
  for (const [id, mando] of mandos) {
    const simbolo = simbolos.get(id);
    if (simbolo !== undefined && mando.value !== mando.defaultValue)
      poner(id, valorDe(simbolo, Number(mando.value)));
  }
  encender(simboloEn(figura.querySelector('[data-simbolo]:hover') ?? document.activeElement));
  if (pendiente === null) return;
  empezar(pendiente.empieza);
  if (pendiente.sigue !== null) seguir(pendiente.sigue);
  if (pendiente.acaba) soltar();
  else if (cogido()) figura.setPointerCapture(pendiente.empieza.pointerId);
}
