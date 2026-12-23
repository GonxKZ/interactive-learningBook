import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'comportamiento-observable',
  nombre: 'comportamiento observable',
  ingles: 'observable behavior',
  variantes: ['comportamientos observables', 'observable behavior'],
  necesidad:
    'Si un compilador tuviera que hacer cada paso del programa, no podría mejorar nada. Hay que decir cuáles se pueden comprobar.',
  definicion:
    'Lo que un programa hace y se puede ver desde fuera. En C son los accesos `volatile`, lo que queda escrito en los archivos al acabar y la conversación con quien está delante.',
  frontera:
    'El tiempo que tarda no entra, ni la memoria que usa. Tampoco lo que haya en las variables a mitad de camino. Y si en el programa hay comportamiento indefinido, la norma ya no promete nada de esto.',
  falsosAmigos: [
    {
      palabra: 'efecto secundario',
      idioma: 'es',
      aclaracion:
        'Guardar en una variable es un efecto secundario para la norma de C. No es observable si nadie lo nota.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Lo define la norma con tres condiciones.',
    },
    cpp: {
      como: 'La misma idea. Quien hace un compilador la llama la regla del «como si».',
    },
    java: {
      como: 'La especificación no usa el nombre. Lo que un hilo puede ver de otro lo dice su modelo de memoria.',
    },
    python: {
      como: 'No está definido con ese nombre.',
    },
    rust: {
      como: 'La referencia no lo ha fijado del todo.',
    },
    cuda: {
      como: 'El de C++, y además lo que se deja en la memoria de la tarjeta.',
    },
  },
  vecinos: [
    {
      termino: 'maquina-abstracta',
      vinculo: 'presupone',
      explicacion: 'Se compara lo que se ve en ella con lo que se ve en el ordenador.',
    },
    {
      termino: 'volatile',
      vinculo: 'presupone',
      explicacion: 'Es la palabra con la que se pide que un acceso cuente.',
    },
    {
      termino: 'efecto-secundario',
      vinculo: 'se-distingue-de',
      explicacion: 'Hay efectos que solo se ven dentro del programa, y esos se pueden quitar.',
    },
  ],
  citas: [
    {
      recurso: '04-especificacion-2024-wg14-c23-n3220',
      lugar: '§5.1.2.4, p. 14',
    },
  ],
});
