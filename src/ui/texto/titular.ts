import { separarEnTitular } from '#dominio/texto/uniones.ts';
import { escapar } from '#ui/evidencia/codigo/html.ts';

/** Un título o una frase del plan, en HTML: no parte «Cortex-M4» por el guion ni separa «2 ns». El texto no cambia. */
export function titularHtml(titular: string): string {
  return separarEnTitular(titular)
    .map(({ texto, junto }) => (junto ? `<span class="entero">${escapar(texto)}</span>` : escapar(texto)))
    .join('');
}
