/**
 * Los botones de copiar de los visores. Un solo oyente para toda la página: cada botón dice en
 * `data-copiar` qué plantilla guarda su texto, que es el que se enseña, sin números de línea ni marcas.
 *
 * Es todo el JavaScript que los visores cargan al abrir la página; los botones solo se ven si el
 * navegador ejecuta JavaScript (evidencia.css).
 */
const DURACION_DEL_AVISO = 2000;

function avisar(boton: HTMLButtonElement, texto: string): void {
  const original = boton.dataset['etiqueta'] ?? boton.textContent;
  boton.dataset['etiqueta'] = original;
  boton.textContent = texto;
  window.setTimeout(() => {
    boton.textContent = original;
  }, DURACION_DEL_AVISO);
}

document.addEventListener('click', (evento) => {
  const boton = evento.target instanceof Element ? evento.target.closest('button[data-copiar]') : null;
  if (!(boton instanceof HTMLButtonElement)) return;
  const plantilla = document.getElementById(boton.dataset['copiar'] ?? '');
  const texto = plantilla instanceof HTMLTemplateElement ? (plantilla.content.textContent ?? '') : '';
  navigator.clipboard.writeText(texto).then(
    () => {
      avisar(boton, 'Copiado');
    },
    () => {
      avisar(boton, 'No se pudo');
    },
  );
});
