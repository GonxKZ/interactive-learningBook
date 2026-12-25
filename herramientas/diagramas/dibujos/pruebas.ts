/** Qué pregunta contesta cada comprobación, de la que se pasa a cada momento a la que se pasa una vez. */
import type { Diagrama } from '../diagrama.ts';

const FILAS: readonly {
  cuando: string;
  detalle: string;
  cuales: readonly (readonly [nombre: string, pregunta: string])[];
}[] = [
  {
    cuando: 'Al escribir',
    detalle: 'En segundos',
    cuales: [
      ['Tipos', '¿Encajan las piezas entre sí?'],
      ['Ejemplos', '¿Hace lo que esperaba en este caso?'],
      ['Propiedades', '¿Qué es cierto siempre, con datos al azar?'],
    ],
  },
  {
    cuando: 'Al entregar',
    detalle: 'En minutos',
    cuales: [
      ['Contenido', '¿Está todo lo prometido y bien enlazado?'],
      ['Construcción', '¿Sale bien un libro, y se para uno con errores?'],
      ['Navegador', '¿Funciona con el ratón, el dedo y el teclado?'],
    ],
  },
  {
    cuando: 'Al juntarlo',
    detalle: 'El libro entero',
    cuales: [
      ['Auditoría visual', '¿Algo se pisa, se corta o no se lee?'],
      ['Accesibilidad', '¿Sirve para cualquier persona?'],
      ['Rendimiento', '¿Sigue siendo rápido?'],
    ],
  },
];

const diagrama: Diagrama = {
  id: 'pruebas',
  cuenta: `Las comprobaciones, de la más frecuente a la menos. ${FILAS.map(
    ({ cuando, cuales }) =>
      `${cuando}: ${cuales.map(([nombre, pregunta]) => `${nombre.toLowerCase()} (${pregunta.charAt(0)}${pregunta.charAt(1).toLowerCase()}${pregunta.slice(2)})`).join(', ')}.`,
  ).join(' ')} Y aparte, la mutación: si se estropea el código, ¿alguna prueba lo nota?`,
  ancho: 920,
  dibujar: (hoja) => {
    let y = 40;
    for (const { cuando, detalle, cuales } of FILAS) {
      const cajas = hoja.fila(
        { x: 190, y, ancho: 690, hueco: 16 },
        cuales.map(([titulo, texto]) => ({ titulo, texto })),
      );
      hoja.texto({ x: 40, y: y + 14, ancho: 140 }, cuando, { tamano: 17, cara: 'firme', tinta: 'acento' });
      hoja.texto({ x: 40, y: y + 40, ancho: 140 }, detalle, {
        tamano: 14,
        cara: 'cursiva',
        tinta: 'secundaria',
      });
      y += (cajas[0]?.alto ?? 0) + 22;
    }
    hoja.caja(
      { x: 40, y: y + 6, ancho: 840 },
      {
        titulo: 'Y aparte, la mutación: ¿sirven las pruebas?',
        icono: 'lupa',
        texto:
          'Se estropea el código a propósito, línea a línea, y se mira si alguna prueba se da cuenta. Al menos tres de cada cuatro veces, en cada archivo.',
        tono: 'tinta',
      },
    );
  },
};
export default diagrama;
