/**
 * Lo poco que los visores hacen con JavaScript al abrir la página, con un solo oyente para todos:
 *
 * - Copiar. Cada botón dice en `data-copiar` qué plantilla guarda su texto, que es el que se enseña,
 *   sin números de línea ni marcas. Sin JavaScript los botones no se ven (evidencia.css).
 * - Ir desde las líneas de un error a las mismas en el código de la página cierra antes la ventana,
 *   que si no se quedaría encima de lo que se quiere ver.
 */
const DURACION_DEL_AVISO = 2000;

/**
 * Un lector de pantalla no siempre lee que el botón ha cambiado de nombre: el resultado se anuncia
 * aquí, y se borra después sin decir nada.
 */
const anuncio = document.createElement('div');
anuncio.className = 'solo-lector';
anuncio.setAttribute('role', 'status');
document.body.append(anuncio);

function avisar(boton: HTMLButtonElement, texto: string, dicho: string): void {
  const original = boton.dataset['etiqueta'] ?? boton.textContent;
  boton.dataset['etiqueta'] = original;
  boton.textContent = texto;
  anuncio.textContent = dicho;
  window.setTimeout(() => {
    boton.textContent = original;
    anuncio.textContent = '';
  }, DURACION_DEL_AVISO);
}

function copiar(boton: HTMLButtonElement): void {
  const plantilla = document.getElementById(boton.dataset['copiar'] ?? '');
  const texto = plantilla instanceof HTMLTemplateElement ? plantilla.content.textContent : '';
  // Sin https el navegador no tiene portapapeles y `navigator.clipboard` no existe: el error se
  // convierte en un «No se pudo» como cualquier otro.
  Promise.resolve()
    .then(() => navigator.clipboard.writeText(texto))
    .then(
      () => {
        avisar(boton, 'Copiado', 'Copiado');
      },
      () => {
        avisar(boton, 'No se pudo', 'No se pudo copiar');
      },
    );
}

document.addEventListener('click', (evento) => {
  if (!(evento.target instanceof Element)) return;
  const boton = evento.target.closest('button[data-copiar]');
  if (boton instanceof HTMLButtonElement) {
    copiar(boton);
    return;
  }
  const ventana = evento.target.closest('a.lugar-ir')?.closest('[popover]');
  if (ventana instanceof HTMLElement) ventana.hidePopover();
});
