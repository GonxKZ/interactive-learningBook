/** Desde cualquier apartado se puede seguir hacia arriba, por la historia, o hacia abajo, por la máquina. */
import type { Diagrama } from '../diagrama.ts';

const diagrama: Diagrama = {
  id: 'dos-sentidos',
  cuenta:
    'Desde el apartado que se está leyendo se puede seguir en dos sentidos. Hacia arriba están los momentos históricos, los mitos y las obras. Hacia abajo, las láminas, los programas, los laboratorios y los rayos X.',
  ancho: 920,
  dibujar: (hoja) => {
    const arriba = hoja.fila({ x: 210, y: 40, ancho: 670, hueco: 20 }, [
      { titulo: 'Los hitos', icono: 'reloj', texto: 'Cuándo se pudo hacer por primera vez.' },
      { titulo: 'Los mitos', icono: 'persona', texto: 'Lo que casi todos creemos y no es verdad.' },
      { titulo: 'Las obras', icono: 'estante', texto: 'El artículo o la norma donde está escrito.' },
    ]);
    const centro = hoja.caja(
      { x: 210, y: 182, ancho: 670, alto: 62 },
      { titulo: 'El apartado que estás leyendo', icono: 'libro', tono: 'tinta' },
    );
    const abajo = hoja.fila({ x: 210, y: 300, ancho: 670, hueco: 12, anchos: [146, 162, 182, 144] }, [
      { titulo: 'Láminas', icono: 'cubo', texto: 'Qué piezas tiene.' },
      { titulo: 'Programas', icono: 'terminal', texto: 'Qué hace al ejecutarse.' },
      { titulo: 'Laboratorios', icono: 'chip', texto: 'Qué pasa si lo cambias.' },
      { titulo: 'Rayos X', icono: 'capas', texto: 'Qué bytes salen de ahí.' },
    ]);
    for (const una of arriba)
      hoja.flecha([centro, 'arriba', (una.x + una.ancho / 2 - 210) / 670], [una, 'abajo'], {
        tinta: 'acento',
      });
    for (const una of abajo)
      hoja.flecha([centro, 'abajo', (una.x + una.ancho / 2 - 210) / 670], [una, 'arriba'], {
        tinta: 'acento',
      });
    hoja.texto({ x: 40, y: 48, ancho: 150 }, 'Hacia arriba, la historia', {
      tamano: 19,
      cara: 'firme',
      tinta: 'acento',
    });
    hoja.texto({ x: 40, y: 104, ancho: 150 }, 'Qué obligó a inventarlo.', { tamano: 14.5, cara: 'cursiva' });
    hoja.texto({ x: 40, y: 310, ancho: 150 }, 'Hacia abajo, la máquina', {
      tamano: 19,
      cara: 'firme',
      tinta: 'acento',
    });
    hoja.texto({ x: 40, y: 366, ancho: 150 }, 'De qué está hecho.', { tamano: 14.5, cara: 'cursiva' });
  },
};
export default diagrama;
