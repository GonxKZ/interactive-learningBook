import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'regla-del-marco',
  nombre: 'regla del marco',
  ingles: 'frame rule',
  variantes: ['frame rule'],
  necesidad:
    'Una función que cambia dos celdas se llama desde un programa que tiene mil. No se puede escribir en su contrato que las otras 998 siguen igual, porque ni las conoce.',
  definicion:
    'Lo que está demostrado de un código con su trozo de memoria sigue valiendo cuando hay más memoria al lado, y lo de al lado queda como estaba. Si se tiene `{P} código {Q}`, se tiene también `{P ∗ R} código {Q ∗ R}` para cualquier `R`.',
  frontera:
    'Solo se puede poner al lado lo que está separado. Si `R` habla de una de las celdas de `P`, no hay `P ∗ R` y la regla no se aplica.',
  falsosAmigos: [
    {
      palabra: 'marco',
      idioma: 'es',
      aclaracion:
        'El de una llamada en la pila y el de una página en la memoria física son otras dos cosas. Este es lo que rodea a la parte que se toca, como el de un cuadro.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'logica-de-separacion',
      vinculo: 'parte-de',
      explicacion: 'Es la regla que hace que merezca la pena separar.',
    },
  ],
  citas: [
    {
      recurso: '10-2018-jung-et-al-iris-from-the-ground-up-jfp18',
      lugar: 'figura 1, regla HOARE-FRAME',
    },
  ],
});
