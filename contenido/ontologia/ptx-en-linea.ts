import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ptx-en-linea',
  nombre: 'PTX en línea',
  ingles: 'inline PTX',
  variantes: ['inline PTX', 'PTX dentro de C++'],
  necesidad:
    'Hay instrucciones de la GPU que no tienen ninguna función de CUDA, y leer el número de carril o el reloj son casos de todos los días.',
  definicion:
    'Instrucciones de PTX escritas dentro del código de C++ con `asm`. Detrás de los dos puntos se dice qué variables entran y salen, y el compilador les busca registros.',
  frontera:
    'El compilador no entiende lo que pone dentro. Copia el texto en el PTX, y si está mal lo dirá `ptxas`.',
  falsosAmigos: [
    {
      palabra: 'ensamblador en línea',
      idioma: 'es',
      aclaracion:
        'En un programa de CPU lo que se escribe llega tal cual al procesador. Aquí todavía hay que traducirlo a SASS, y `ptxas` puede cambiarlo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'arquitectura-virtual',
      vinculo: 'presupone',
      explicacion: 'Solo se pueden usar las instrucciones que tenga la que se ha elegido.',
    },
  ],
  citas: [{ recurso: '17-2026-nvidia-inline-ptx-13-5', lugar: 'cap. 1, págs. 3 a 5' }],
});
