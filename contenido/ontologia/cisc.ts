import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cisc',
  nombre: 'CISC',
  ingles: 'complex instruction set computer',
  variantes: ['complex instruction set computer'],
  necesidad: 'Para defender los repertorios sencillos había que poner nombre a los que ya había.',
  definicion:
    '[[isa|ISA]] con instrucciones que hacen varias cosas a la vez, como leer de la memoria y sumar, y casi siempre de longitud variable. x86-64 y el VAX son dos ejemplos.',
  frontera:
    'Describe el repertorio, no lo que pasa dentro. Un Zen 4 convierte las instrucciones de x86-64 en operaciones internas de formato regular, así que la diferencia con un RISC está sobre todo en el decodificador.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'risc',
      vinculo: 'alternativa-a',
      explicacion: 'Quienes acuñaron el nombre lo hicieron para proponer lo contrario.',
    },
    {
      termino: 'microcodigo',
      vinculo: 'se-implementa-con',
      explicacion: 'El microcódigo hacía barato añadir instrucciones complejas, y por eso crecieron tanto.',
    },
  ],
  citas: [{ recurso: 'patterson-ditzel-1980-case-for-risc', lugar: 'págs. 25 a 28' }],
});
