/** Cambia entre el tema claro y el oscuro con la tecla `t`, y con lo que lleve `data-mando="tema"`. */
import {
  CLAVE_TEMA,
  debeIgnorarAtajo,
  leerTemaGuardado,
  siguienteTema,
} from '#aplicacion/lectura/preferencias.ts';
import { hayDialogoEncima } from './encima.ts';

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

for (const mando of document.querySelectorAll('[data-mando="tema"]')) {
  mando.addEventListener('click', cambiarTema);
}
document.addEventListener('keydown', (evento) => {
  const foco = evento.target instanceof HTMLElement ? evento.target : null;
  const ignorar = debeIgnorarAtajo({
    ctrlKey: evento.ctrlKey,
    metaKey: evento.metaKey,
    altKey: evento.altKey,
    etiqueta: foco?.tagName ?? null,
    editable: foco?.isContentEditable === true,
  });
  if (ignorar || evento.defaultPrevented || evento.key.toLowerCase() !== 't' || hayDialogoEncima()) return;
  evento.preventDefault();
  cambiarTema();
});
