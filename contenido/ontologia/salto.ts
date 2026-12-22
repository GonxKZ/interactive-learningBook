import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'salto',
  nombre: 'salto',
  ingles: 'jump',
  variantes: ['saltos', 'jump', 'branch'],
  necesidad:
    'Si el contador de programa solo avanzara, cada orden se ejecutaría una vez, y para sumar mil números harían falta mil órdenes de sumar.',
  definicion:
    '[[instruccion|Instrucción]] que escribe en el [[contador-de-programa|contador de programa]], de modo que se sigue por otro sitio. Es condicional si solo lo hace cuando se cumple algo, por ejemplo que el último resultado haya sido 0.',
  frontera:
    'Para saber adónde ir después de un salto condicional hay que esperar a saber si se cumple la condición. Los procesadores rápidos no esperan: apuestan por un camino, y si se equivocan tiran lo que habían hecho.',
  falsosAmigos: [],
  lenguajes: {
    c: {
      como: 'Los escribe el compilador al traducir `if`, `while`, `for` y las llamadas. A mano se pide con `goto`, dentro de la misma función.',
      codigo: 'if (n == 0) goto fin;',
    },
    cpp: {
      como: 'Igual que en C. Una excepción también salta, y por el camino destruye los objetos locales.',
    },
    java: {
      como: 'La palabra `goto` está reservada y no hace nada. Se puede salir de varios bucles con `break` y una etiqueta.',
    },
    python: {
      noExiste:
        'No hay saltos escritos a mano. Los pone el intérprete al traducir los bucles y las condiciones.',
    },
    rust: {
      como: 'No hay `goto`. Los bucles pueden llevar un nombre, y `break` puede salir del que se le diga.',
    },
    cuda: { como: 'Los hay, y cuestan más si los hilos de un mismo grupo no van todos por el mismo lado.' },
  },
  vecinos: [
    {
      termino: 'contador-de-programa',
      vinculo: 'presupone',
      explicacion: 'Es el registro en el que escribe.',
    },
    {
      termino: 'bandera',
      vinculo: 'presupone',
      explicacion: 'Un salto condicional la consulta para decidir.',
    },
  ],
  citas: [
    { recurso: 'von-neumann-1945-edvac', lugar: '§14.3, p. 37' },
    { recurso: 'dive-into-systems-2020-c5-cpu', lugar: '§5.5.1' },
  ],
});
