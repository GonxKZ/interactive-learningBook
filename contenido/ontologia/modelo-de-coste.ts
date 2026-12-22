import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'modelo-de-coste',
  nombre: 'modelo de coste',
  ingles: 'cost model',
  variantes: ['modelos de coste', 'cost model'],
  necesidad:
    'Para contar pasos hay que haber decidido antes qué es un paso. Si no se dice, dos personas cuentan cosas distintas y las dos creen tener razón.',
  definicion:
    'Acuerdo sobre qué operaciones hace una máquina imaginaria y cuánto cuesta cada una. Con él se cuenta el coste de un algoritmo sin ejecutarlo.',
  frontera:
    'Un modelo no se equivoca al contar, pero puede no ver algo que en la máquina de verdad importa. El modelo RAM no distingue un dato cercano de uno lejano, y por eso no puede explicar que sumar una lista barajada tarde más.',
  falsosAmigos: [
    {
      palabra: 'coste',
      idioma: 'es',
      aclaracion:
        'Aquí no es dinero ni son segundos. Son las unidades que el modelo haya decidido contar, instrucciones o bloques movidos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'orden-de-crecimiento',
      vinculo: 'se-distingue-de',
      explicacion: 'El modelo dice qué se cuenta. El orden de crecimiento dice cómo aumenta lo contado.',
    },
  ],
  citas: [
    {
      recurso: 'erickson-algorithms-2019',
      lugar: 'p. 384, nota 6',
    },
    {
      recurso: 'mit-6851-lec7',
      lugar: 'p. 1',
    },
  ],
});
