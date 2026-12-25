/** De la biblioteca, que no se toca, a lo que el libro sabe de cada obra. */
import type { Diagrama } from '../diagrama.ts';

const diagrama: Diagrama = {
  id: 'datos',
  cuenta:
    'De la biblioteca al libro. Los dos archivos maestros solo se leen. De ellos sale una copia con las fichas, sellada para que nadie la cambie a mano. Encima se ponen las tablas que sí se escriben a mano: correcciones, tildes, resúmenes y obras añadidas. Todo junto se comprueba y se abre con una sola función.',
  ancho: 920,
  dibujar: (hoja) => {
    const maestros = hoja.caja(
      { x: 40, y: 40, ancho: 250, alto: 150 },
      {
        titulo: 'La biblioteca',
        icono: 'estante',
        tono: 'fuera',
        texto: 'Los documentos y los dos archivos que los catalogan. Están fuera, y aquí solo se leen.',
        pie: 'CATALOGO_MAESTRO.json',
      },
    );
    const copia = hoja.caja(
      { x: 372, y: 40, ancho: 508, alto: 150 },
      {
        titulo: 'Las fichas, copiadas y selladas',
        icono: 'candado',
        texto:
          'Una obra en cada línea, sin documentos ni rutas personales. El sello guarda la huella de cada archivo: si alguien cambia uno a mano, la biblioteca no se abre y dice cuál.',
        pie: 'datos/instantanea/',
      },
    );
    hoja.flecha([maestros, 'derecha'], [copia, 'izquierda'], { texto: 'se copia\ny se sella' });
    const marco = hoja.marco(
      { x: 40, y: 236, ancho: 540, alto: 284 },
      'Lo que se escribe a mano, sin tocar los maestros',
    );
    const primeras = hoja.fila({ x: 56, y: 274, ancho: 508, hueco: 14 }, [
      {
        titulo: 'Correcciones',
        texto: 'Lo que el catálogo dice mal, con su motivo.',
        pie: 'datos/correcciones/',
      },
      {
        titulo: 'Tildes',
        texto: 'Al quitarlas, tiene que quedar el texto de antes.',
        pie: 'datos/ortografia/',
      },
    ]);
    const bajo = Math.max(...primeras.map((una) => una.y + una.alto)) + 14;
    hoja.fila({ x: 56, y: bajo, ancho: 508, hueco: 14 }, [
      { titulo: 'Resúmenes', texto: 'Qué cuenta cada obra.', pie: 'datos/textos/obras/' },
      { titulo: 'Obras añadidas', texto: 'Las que faltaban.', pie: 'datos/anadidas/' },
    ]);
    const abre = hoja.caja(
      { x: 650, y: 274, ancho: 230, alto: 172 },
      {
        titulo: 'Se comprueba y se abre',
        icono: 'visto',
        texto: 'Si algo no cuadra, no se abre: salen todos los fallos, cada uno con su sitio.',
        pie: 'abrirBiblioteca()',
        tono: 'tinta',
      },
    );
    hoja.flecha([copia, 'abajo', (abre.x + abre.ancho / 2 - copia.x) / copia.ancho], [abre, 'arriba']);
    hoja.flecha([marco, 'derecha'], [abre, 'izquierda', (marco.y + marco.alto / 2 - abre.y) / abre.alto]);
  },
};
export default diagrama;
