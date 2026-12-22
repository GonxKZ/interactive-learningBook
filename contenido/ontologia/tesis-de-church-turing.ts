import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tesis-de-church-turing',
  nombre: 'tesis de Church y Turing',
  ingles: 'Church–Turing thesis',
  variantes: ['Church–Turing thesis', 'Church-Turing thesis', 'tesis de Church-Turing'],
  necesidad:
    'Los teoremas hablan de máquinas de Turing, y la pregunta era qué se puede calcular siguiendo reglas. Hay que decir qué une una cosa con la otra.',
  definicion:
    'Afirmación de que todo lo que se puede calcular siguiendo reglas mecánicas lo puede calcular una [[maquina-de-turing|máquina de Turing]].',
  frontera:
    'No es un teorema. Compara una definición exacta con una idea que tenemos en la cabeza, y eso no se puede demostrar. Lo que sí está demostrado es que las máquinas de Turing y el cálculo λ de Church calculan lo mismo. Tampoco dice nada de cuánto se tarda.',
  falsosAmigos: [
    {
      palabra: 'tesis',
      idioma: 'es',
      aclaracion:
        'En la universidad es el trabajo con el que se obtiene el doctorado. Aquí es una afirmación que se sostiene con argumentos y que se podría desmentir.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'maquina-de-turing',
      vinculo: 'presupone',
      explicacion: 'Es la mitad exacta de la afirmación.',
    },
  ],
  citas: [
    { recurso: 'turing-1936-computable-numbers', lugar: '§9, p. 249' },
    { recurso: 'turing-1936-computable-numbers', lugar: 'apéndice, p. 263' },
    { recurso: 'erickson-2018-turing-machines', lugar: 'pp. 1 y 2' },
  ],
});
