import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'derrame',
  nombre: 'derrame',
  ingles: 'spill',
  variantes: ['derrames', 'derramar', 'spill code', 'spilling'],
  necesidad: 'Hay líneas en las que hacen falta a la vez más valores que registros tiene el procesador.',
  definicion:
    'Guardar en la [[pila]] un valor que no cabe en los [[registro|registros]]. Se escribe allí cuando se calcula y se vuelve a cargar antes de usarlo.',
  frontera:
    'El valor no deja de pasar por los registros. Los ocupa un momento en cada carga, y por eso después de derramar hay que volver a repartir. Una constante o una dirección no hace falta guardarlas, porque cuesta menos volver a calcularlas.',
  falsosAmigos: [
    {
      palabra: 'desbordamiento de pila',
      idioma: 'es',
      aclaracion:
        'Es quedarse sin sitio en la pila, y acaba con el programa. Un derrame usa la pila a propósito, y el programa sigue haciendo lo mismo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'asignacion-de-registros',
      vinculo: 'parte-de',
      explicacion: 'Es lo que hace cuando no hay registros para todos.',
    },
    {
      termino: 'marco-de-llamada',
      vinculo: 'presupone',
      explicacion: 'El sitio de cada valor derramado está en el marco de su función.',
    },
    {
      termino: 'registro-preservado',
      vinculo: 'se-distingue-de',
      explicacion:
        'Usar uno también obliga a escribir en la pila, pero una sola vez al entrar y otra al salir, y lo que se guarda es de quien llamó.',
    },
  ],
  citas: [
    { recurso: '06-2014-cmu-15411-pfenning-03-register-allocation', lugar: '§7, p. L3.6 y L3.7' },
    { recurso: '06-1996-george-appel-iterated-register-coalescing', lugar: 'p. 302 y 303' },
  ],
});
