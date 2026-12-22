import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'marco-de-llamada',
  nombre: 'marco de llamada',
  ingles: 'stack frame',
  variantes: ['marcos de llamada', 'marco de pila'],
  necesidad:
    'Una función puede estar a medias varias veces a la vez, y cada una necesita sus propias variables.',
  definicion:
    'Trozo de la [[pila]] que corresponde a una llamada: la [[direccion-de-vuelta|dirección de vuelta]], los registros que hay que devolver como estaban, las variables locales que van a la memoria y el relleno.',
  frontera:
    'Aparece al entrar en la función y se suelta al salir. Una función hoja puede no tener casi nada en el suyo. Dónde empieza y dónde acaba depende de quién lo cuente: aquí la dirección de vuelta cuenta como parte del marco de la función llamada.',
  falsosAmigos: [
    {
      palabra: 'marco de página',
      idioma: 'es',
      aclaracion: 'Es un trozo de la memoria física, y no tiene que ver con las llamadas.',
    },
    {
      palabra: 'frame',
      idioma: 'en',
      aclaracion:
        'También se llama *frame* a un paquete de red de Ethernet y a cada imagen de una animación.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'pila', vinculo: 'parte-de', explicacion: 'Los marcos están uno detrás de otro en la pila.' },
    { termino: 'recursion', vinculo: 'presupone', explicacion: 'Cada llamada recursiva tiene el suyo.' },
  ],
  citas: [
    { recurso: 'system-v-2025-amd64-psabi', lugar: '§3.2.2, figura 3.3' },
    { recurso: 'cmu-15213-2015-07-machine-procedures', lugar: 'diapositivas 21-25' },
  ],
});
