import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'command',
  nombre: 'Command',
  ingles: 'Command',
  variantes: ['patrón Command', 'patrón orden'],
  necesidad:
    'Una llamada ocurre y no deja rastro. Para poder deshacerla, repetirla, ponerla en una cola o asignarla a una tecla hay que tenerla guardada en alguna parte.',
  definicion:
    'Patrón que convierte una llamada en un objeto con todo lo que hace falta para ejecutarla más tarde, y a veces también para revertirla.',
  frontera:
    'En un lenguaje con clausuras, la que solo se ejecuta es una clausura y no necesita una clase. La clase vuelve a hacer falta cuando se le pide algo más, como deshacer o decir cuánto ocupa.',
  falsosAmigos: [
    {
      palabra: 'command',
      idioma: 'en',
      aclaracion:
        'En una terminal es el programa que se escribe para que se ejecute. Aquí es un objeto dentro de un programa.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'patron-de-diseno',
      vinculo: 'es-un',
      explicacion: 'Separa a quien decide que se haga algo de quien lo hace, y del momento en que se hace.',
    },
    {
      termino: 'strategy',
      vinculo: 'se-distingue-de',
      explicacion:
        'Una estrategia es una manera de hacer algo y se usa muchas veces con datos distintos. Una orden ya lleva dentro los suyos.',
    },
  ],
  citas: [
    {
      recurso: '15_lib_2014_nystrom_gpp_command',
      lugar: '«Command», «Undo and Redo» y «Classy and Dysfunctional?»',
    },
  ],
});
