/**
 * Lo que hace la página de lectura con JavaScript: cambiar de tema y seguir por dónde va el lector.
 *
 * El apartado que tiene delante se reparte por el canal (`{ tipo: 'llegar', seccion }`) y se marca en el
 * índice. Aquí no hay nada imprescindible: sin JavaScript se lee, se navega y se imprime igual.
 */
import { apartadoDelante } from '#aplicacion/lectura/apartado.ts';
import {
  CLAVE_TEMA,
  debeIgnorarAtajo,
  leerTemaGuardado,
  siguienteTema,
} from '#aplicacion/lectura/preferencias.ts';
import { canal } from './canal.ts';

const raiz = document.documentElement;

function cambiarTema(): void {
  const enOscuro = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const tema = siguienteTema(leerTemaGuardado(raiz.dataset['tema']), enOscuro);
  raiz.dataset['tema'] = tema;
  try {
    localStorage.setItem(CLAVE_TEMA, tema);
  } catch {
    // El navegador no deja guardar: el tema vale hasta que se cierre la página.
  }
  const aviso = document.querySelector('[data-aviso]');
  if (aviso !== null) aviso.textContent = `Tema ${tema}`;
}

function atenderTeclas(evento: KeyboardEvent): void {
  const { target } = evento;
  const foco = target instanceof HTMLElement ? target : null;
  const ignorar = debeIgnorarAtajo({
    ctrlKey: evento.ctrlKey,
    metaKey: evento.metaKey,
    altKey: evento.altKey,
    etiqueta: foco?.tagName ?? null,
    editable: foco?.isContentEditable === true,
  });
  if (ignorar || evento.defaultPrevented) return;
  if (evento.key.toLowerCase() === 't') {
    evento.preventDefault();
    cambiarTema();
  } else if (evento.key === 'Escape' && canal.actual().abiertos.length > 0) {
    canal.enviar({ tipo: 'volver' });
  }
}

/** Deja a la vista el apartado marcado cuando el índice no cabe entero en la ventana. */
function asomar(enlace: HTMLElement, indice: HTMLElement): void {
  const suyo = enlace.getBoundingClientRect();
  const marco = indice.getBoundingClientRect();
  const holgura = suyo.height;
  if (suyo.top < marco.top + holgura) indice.scrollTop += suyo.top - marco.top - holgura;
  else if (suyo.bottom > marco.bottom - holgura) indice.scrollTop += suyo.bottom - marco.bottom + holgura;
}

function seguirLectura(capitulo: string): void {
  const titulares = [...document.querySelectorAll<HTMLElement>('.prosa > :is(h2, h3)[id]')];
  const indice = document.querySelector<HTMLElement>('.indice');
  const enlaces = new Map(
    [...document.querySelectorAll<HTMLAnchorElement>('.indice a')].map((enlace) => [
      decodeURIComponent(enlace.hash.slice(1)),
      enlace,
    ]),
  );
  let delante: string | null = null;
  let cuadro = 0;

  const mirar = (): void => {
    cuadro = 0;
    // Al llegar al final no queda página que subir: el último apartado es el que se tiene delante.
    const alFinal = window.innerHeight + window.scrollY >= raiz.scrollHeight - 2 && window.scrollY > 0;
    const ahora = apartadoDelante(
      titulares.map((titular) => ({ id: titular.id, arriba: titular.getBoundingClientRect().top })),
      alFinal ? window.innerHeight : window.innerHeight * 0.3,
    );
    if (ahora === delante) return;
    if (delante !== null) enlaces.get(delante)?.removeAttribute('aria-current');
    delante = ahora;
    if (ahora === null) return;
    const enlace = enlaces.get(ahora);
    enlace?.setAttribute('aria-current', 'location');
    if (enlace !== undefined && indice !== null) asomar(enlace, indice);
    canal.enviar({ tipo: 'llegar', seccion: `${capitulo}#${ahora}` });
  };
  const alMoverse = (): void => {
    cuadro ||= requestAnimationFrame(mirar);
  };
  window.addEventListener('scroll', alMoverse, { passive: true });
  window.addEventListener('resize', alMoverse, { passive: true });
  mirar();
}

/** En pantallas estrechas el índice se despliega encima del texto: al elegir un apartado, se recoge. */
function recogerIndiceAlElegir(): void {
  const plegable = document.querySelector<HTMLDetailsElement>('.indice > details');
  plegable?.addEventListener('click', ({ target }) => {
    if (target instanceof Element && target.closest('a') !== null) plegable.open = false;
  });
}

/** Una tabla que no cabe se desplaza dentro de su marco: tiene que poder hacerse también con el teclado. */
function alcanzarTablasAnchas(): void {
  const marcos = [...document.querySelectorAll<HTMLElement>('.tabla')];
  const medidor = new ResizeObserver(() => {
    for (const marco of marcos) {
      if (marco.scrollWidth > marco.clientWidth) marco.setAttribute('tabindex', '0');
      else marco.removeAttribute('tabindex');
    }
  });
  for (const marco of marcos) medidor.observe(marco);
}

for (const boton of document.querySelectorAll('[data-mando="tema"]')) {
  boton.addEventListener('click', cambiarTema);
}
document.addEventListener('keydown', atenderTeclas);
const capitulo = document.body.dataset['capitulo'];
if (capitulo !== undefined) {
  recogerIndiceAlElegir();
  alcanzarTablasAnchas();
  seguirLectura(capitulo);
}
