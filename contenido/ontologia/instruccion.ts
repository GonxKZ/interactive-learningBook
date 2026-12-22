import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'instruccion',
  nombre: 'instrucción',
  ingles: 'instruction',
  variantes: ['instrucciones', 'instruction', 'instructions'],
  necesidad:
    'Una máquina que hace siempre lo mismo no necesita que le digan nada. En cuanto puede hacer varias cosas hay que tener una manera de pedirle cada una.',
  definicion:
    'Número que un procesador interpreta como un encargo pequeño: sumar, copiar, saltar a otro sitio. Lleva un [[codigo-de-operacion|código de operación]] y lo que haga falta para saber con qué se trabaja.',
  frontera:
    'Una línea de C no es una instrucción. Suele traducirse a varias, y a veces a ninguna. Tampoco es siempre una sola acción dentro del procesador, porque los de x86-64 parten algunas en pasos más pequeños y juntan otras.',
  falsosAmigos: [
    {
      palabra: 'sentencia',
      idioma: 'es',
      aclaracion:
        'Es la unidad con la que se escribe en C, C++ o Java, como `x = y + 1;`. El compilador la convierte en instrucciones.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'codigo-de-operacion',
      vinculo: 'se-implementa-con',
      explicacion: 'Es la parte del número que dice qué hacer.',
    },
    {
      termino: 'programa-almacenado',
      vinculo: 'parte-de',
      explicacion: 'Un programa es una lista de instrucciones.',
    },
  ],
  citas: [
    { recurso: 'von-neumann-1945-edvac', lugar: '§14.1, p. 37, y §15.3, p. 40' },
    { recurso: 'dive-into-systems-2020-c5-cpu', lugar: '§5.5.3' },
  ],
});
