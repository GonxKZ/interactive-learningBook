/** Qué enseña el instrumento, qué deja fuera y de dónde salen sus reglas. */
import type { FichaDeMesa } from '../../laboratorios/nucleo/motor.ts';

const C23 = '04-especificacion-2024-wg14-c23-n3220';
const CPP23 = '07-spec-2023-wg21-cpp23-n4950';

export const ficha: FichaDeMesa = {
  id: 'ins-texto-y-tiempo',
  titulo: 'Texto y tiempo',
  resumen:
    'Un programa dibujado con dos ejes: hacia abajo, sus líneas; hacia la derecha, los pasos de su ejecución.',
  representa: [
    'Dónde se puede escribir cada nombre, línea a línea, con los huecos que abre otra declaración igual.',
    'Cuántos objetos llega a haber con un mismo nombre, y cuándo se reserva y se devuelve el sitio de cada uno.',
    'Desde cuándo hasta cuándo vive cada objeto, que en C++ puede ser menos que lo que dura su sitio.',
    'A dónde lleva cada puntero en cada instante, también cuando allí ya no hay nada.',
    'Lo que las normas de C23 y C++23 dejan sin definir: al llegar ahí la ejecución se para.',
  ],
  omite: [
    'Las direcciones de verdad. Ninguna norma dice dónde se guarda cada cosa, y en la escena de los paréntesis el reparto es un modelo que usa el primer hueco en el que cabe el bloque.',
    'Lo que hace el compilador al optimizar, que puede quitar variables enteras si el resultado es el mismo.',
    'Los demás hilos. Una variable `thread_local` se dibuja una vez porque aquí solo hay un hilo.',
    'Lo que cuesta cada paso. Una columna es una línea que se ejecuta, y no una cantidad de tiempo.',
  ],
  matices: [
    {
      id: 'designa',
      verbo: 'apunta',
      directa: 'se refiere a',
      inversa: 'es a lo que se refiere',
      queSignifica: 'Un nombre escrito en el texto lleva a un objeto, y a cuál depende del momento.',
    },
  ],
  fuentes: [
    { recurso: C23, lugar: '§6.2.1, §6.2.2, §6.2.4, §6.3.2.1, §6.7.11 y §7.24.3' },
    { recurso: CPP23, lugar: '§6.4, §6.7.3, §6.7.4, §6.7.5, §6.9.3.2, §7.6.2.9 y §8.8' },
  ],
};
