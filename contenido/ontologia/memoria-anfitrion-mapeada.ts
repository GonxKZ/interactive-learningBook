import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'memoria-anfitrion-mapeada',
  nombre: 'memoria mapeada',
  ingles: 'mapped memory, zero-copy memory',
  variantes: ['zero-copy', 'copia cero', 'mapped memory'],
  necesidad:
    'A veces un kernel solo necesita unos pocos datos de un montón que está en la CPU, y copiarlo entero cuesta más que el cálculo.',
  definicion:
    'Memoria fijada de la CPU que un kernel lee y escribe con un puntero corriente. Cada lectura cruza el bus.',
  frontera:
    'No se guarda nada en la GPU de una pasada a la siguiente. Quien lee dos veces lo mismo cruza el bus dos veces.',
  falsosAmigos: [
    {
      palabra: 'copia cero',
      idioma: 'es',
      aclaracion:
        'Los datos se copian igual, a trozos y cuando el kernel los pide. Lo que falta es la copia que hacía el programa.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'memoria-fijada',
      vinculo: 'es-un',
      explicacion: 'La que devuelve `cudaMallocHost` ya viene mapeada.',
    },
    {
      termino: 'memoria-global',
      vinculo: 'se-distingue-de',
      explicacion: 'Se lee con la misma instrucción, y tarda lo que tarde el bus.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§2.6.3.1' },
    { recurso: '17-2026-nvidia-cuda-best-practices-13-5', lugar: '§10.1.3' },
  ],
});
