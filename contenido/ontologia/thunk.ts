import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'thunk',
  nombre: 'thunk',
  ingles: 'thunk',
  variantes: ['thunks'],
  necesidad:
    'Hay que pasarle a alguien una cuenta sin hacer, para que la haga él cuando le convenga y las veces que le convenga. Una función sabe recibir valores, y una cuenta sin hacer no es ninguno.',
  definicion:
    'Trozo de programa sin parámetros que calcula una [[expresion|expresión]] cuando se le llama. Lleva consigo dónde están las variables que la expresión necesita.',
  frontera:
    'Si además guarda el resultado para no repetir la cuenta, es lo que usa la evaluación perezosa. El del paso por nombre no guarda nada y calcula cada vez.',
  falsosAmigos: [
    {
      palabra: 'thunk de ajuste',
      idioma: 'es',
      aclaracion:
        'En C++ se llama así también a unas pocas instrucciones que corrigen la dirección del objeto antes de saltar a una función virtual.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'paso-por-nombre',
      vinculo: 'presupone',
      explicacion: 'Es lo que recibe el procedimiento en lugar del valor.',
    },
    { termino: 'funcion', vinculo: 'es-un', explicacion: 'Es una función que no recibe nada.' },
  ],
  citas: [{ recurso: '05-2005-wirth-good-ideas-through-the-looking-glass', lugar: '§4.6, p. 17' }],
});
