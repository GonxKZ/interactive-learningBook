/** Las preguntas que el servidor local le hace a cada petición antes de contestar. */
import type { Diagrama } from '../diagrama.ts';

const diagrama: Diagrama = {
  id: 'servidor',
  cuenta:
    'Qué mira el servidor local antes de contestar. Primero, que la petición venga de esta máquina, con el nombre de esta máquina y desde una página del libro. Después, si pide una página, la entrega. Si pide un documento, solo lo entrega si su ruta es la de una obra del catálogo.',
  ancho: 920,
  dibujar: (hoja) => {
    const pide = hoja.caja(
      { x: 40, y: 104, ancho: 190, alto: 96 },
      { titulo: 'El navegador pide algo', icono: 'mundo', tono: 'acento' },
    );
    const mira = hoja.caja(
      { x: 300, y: 40, ancho: 270, alto: 224 },
      {
        titulo: '¿Quién lo pide?',
        icono: 'candado',
        texto:
          'Tiene que venir de esta misma máquina, con el nombre de esta máquina y desde una página del libro. Otro sitio puede enlazar un documento, pero no leerlo por su cuenta.',
        pie: '127.0.0.1',
      },
    );
    const pagina = hoja.caja(
      { x: 640, y: 40, ancho: 240 },
      {
        titulo: 'Una página',
        icono: 'libro',
        texto: 'Ya construida y comprimida.',
        pie: 'dist/',
        tono: 'tinta',
      },
    );
    const documento = hoja.caja(
      { x: 640, y: pagina.y + pagina.alto + 28, ancho: 240 },
      {
        titulo: 'Un documento',
        icono: 'estante',
        texto: 'Solo si su ruta es la de una obra del catálogo.',
        pie: '/documentos/',
        tono: 'tinta',
      },
    );
    const no = hoja.caja(
      { x: 300, y: 316, ancho: 270 },
      {
        titulo: 'No se entrega',
        texto: 'Ni carpetas, ni los archivos maestros, ni nada de fuera.',
        tono: 'fuera',
      },
    );
    hoja.flecha([pide, 'derecha'], [mira, 'izquierda', (pide.y + pide.alto / 2 - mira.y) / mira.alto]);
    hoja.flecha([mira, 'derecha', (pagina.y + pagina.alto / 2 - mira.y) / mira.alto], [pagina, 'izquierda']);
    hoja.flecha(
      [mira, 'derecha', (documento.y + documento.alto / 2 - mira.y) / mira.alto],
      [documento, 'izquierda'],
    );
    hoja.flecha([mira, 'abajo'], [no, 'arriba'], { texto: 'si no', rayas: true });
    hoja.flecha([documento, 'abajo'], [no, 'derecha'], {
      texto: 'si no está en el catálogo',
      rayas: true,
      lado: 'abajo',
    });
  },
};
export default diagrama;
