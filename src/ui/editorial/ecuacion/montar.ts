/**
 * `<Ecuacion>` en marcha. Tocar un símbolo lo enciende en todas partes y dice qué es; tirar de él, en la fórmula o
 * en su tira, cambia su valor. Las curvas de los demás se mueven, porque ahora parten de otro sitio.
 */
import type { Ecuacion } from '#dominio/explicaciones/ecuacion.ts';
import { alturaDe, escalaDe, inicialesDe, perfilesDe } from '#dominio/explicaciones/formula/perfil.ts';
import type { Valores } from '#dominio/explicaciones/formula/perfil.ts';
import { paradaDe } from '#dominio/explicaciones/formula/recorrido.ts';
import { conUnidad, curvaDe, enFormula, junto } from './dibujo.ts';

const RESULTADO = 'resultado';
/** Los píxeles que hay que tirar de un símbolo de la fórmula para llevarlo de una punta a la otra. */
const TIRON = 320;

export function montar(figura: HTMLElement, ecuacion: Ecuacion): void {
  let valores: Valores = inicialesDe(ecuacion);
  const mandos = new Map(
    [...figura.querySelectorAll<HTMLInputElement>('input[data-mando]')].map((mando) => [
      mando.dataset['mando'] ?? '',
      mando,
    ]),
  );
  const recorridos = new Map(perfilesDe(ecuacion, valores).map(({ id, recorrido }) => [id, recorrido]));

  const encender = (id: string | null) => {
    // Los rótulos se vuelven a escribir cuando cambia el ancho: se buscan cada vez.
    for (const pieza of figura.querySelectorAll<HTMLElement>('[data-simbolo], [data-vale], [data-de]')) {
      const { simbolo, vale, de } = pieza.dataset;
      pieza.toggleAttribute('data-luz', id !== null && (simbolo ?? vale ?? de) === id);
    }
  };

  const pintar = () => {
    const resultado = ecuacion.calcular(valores);
    const perfiles = perfilesDe(ecuacion, valores);
    const escala = escalaDe(perfiles);
    const altura = `${100 * (alturaDe(escala, resultado) ?? 0)}%`;
    ecuacion.simbolos.forEach(({ id, unidad, inicial }, lugar) => {
      const valor = valores[id] ?? inicial;
      const perfil = perfiles[lugar];
      const mando = mandos.get(id);
      const tira = mando?.closest<HTMLElement>('.ec-tira');
      if (perfil === undefined || mando === undefined || !tira) return;
      const { linea, relleno } = curvaDe(perfil, escala);
      tira.querySelector('[data-curva]')?.setAttribute('d', linea);
      tira.querySelector('[data-relleno]')?.setAttribute('d', relleno);
      const parada = paradaDe(perfil.recorrido, valor);
      const regla = mando.parentElement;
      regla?.style.setProperty('--sitio', `${(100 * parada) / Math.max(1, perfil.recorrido.length - 1)}%`);
      regla?.style.setProperty('--altura', altura);
      mando.value = String(parada);
      mando.setAttribute('aria-valuetext', conUnidad(valor, unidad));
      const escrito = tira.querySelector('[data-valor]');
      if (escrito !== null) escrito.textContent = junto(valor, unidad);
      for (const hueco of figura.querySelectorAll(`[data-vale="${id}"] .ec-vale`))
        hueco.textContent = enFormula(valor);
    });
    const dicho = conUnidad(resultado, ecuacion.resultado.unidad);
    for (const hueco of figura.querySelectorAll(`[data-vale="${RESULTADO}"] .ec-vale, [data-salida]`))
      hueco.textContent = dicho;
    ajustar();
  };

  /** Con números más largos, la línea de debajo de la fórmula se encoge lo justo para no salirse. */
  const ajustar = () => {
    const numeros = figura.querySelector<HTMLElement>('[data-numeros]');
    if (numeros === null) return;
    numeros.style.fontSize = '';
    const trozos = [...numeros.querySelectorAll('.katex-base')].map((trozo) => trozo.getBoundingClientRect());
    const ancho = (trozos.at(-1)?.right ?? 0) - (trozos[0]?.left ?? 0);
    if (ancho > numeros.clientWidth)
      numeros.style.fontSize = `${(parseFloat(getComputedStyle(numeros).fontSize) * numeros.clientWidth) / ancho}px`;
  };

  const poner = (id: string, parada: number) => {
    const recorrido = recorridos.get(id) ?? [];
    const valor = recorrido[Math.min(recorrido.length - 1, Math.max(0, Math.round(parada)))];
    if (valor === undefined || valor === valores[id]) return;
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

  // — Tirar ——————————————————————————————————————————————————————————————————
  for (const [id, mando] of mandos) mando.addEventListener('input', () => poner(id, Number(mando.value)));
  let tiron: { readonly id: string; readonly x: number; readonly parada: number } | null = null;
  const formula = figura.querySelector<HTMLElement>('[data-lamina]');
  formula?.addEventListener('pointerdown', (evento) => {
    const id = simboloEn(evento.target);
    tocado = id;
    encender(id);
    const mando = id === null ? undefined : mandos.get(id);
    if (id === null || mando === undefined || evento.button !== 0) return;
    evento.preventDefault();
    tiron = { id, x: evento.clientX, parada: Number(mando.value) };
    formula.setPointerCapture(evento.pointerId);
  });
  formula?.addEventListener('pointermove', (evento) => {
    if (tiron === null) return;
    const ultima = (recorridos.get(tiron.id)?.length ?? 1) - 1;
    poner(tiron.id, tiron.parada + ((evento.clientX - tiron.x) / TIRON) * ultima);
  });
  const soltar = () => {
    tiron = null;
  };
  formula?.addEventListener('pointerup', soltar);
  formula?.addEventListener('pointercancel', soltar);

  // Lo que ya se había movido, o se estaba señalando, cuando ha llegado este módulo.
  for (const [id, mando] of mandos) if (mando.value !== mando.defaultValue) poner(id, Number(mando.value));
  encender(simboloEn(figura.querySelector('[data-simbolo]:hover') ?? document.activeElement));
}
