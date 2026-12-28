import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'rango-y-seleccion',
  nombre: 'rango y selección',
  ingles: 'rank and select',
  variantes: ['rango', 'selección', 'rank', 'select'],
  necesidad:
    'Con un bit por cosa se dice cuáles están, y para saber qué puesto ocupa una entre las que están hay que contar todos los unos de delante.',
  definicion:
    'Dos preguntas a un vector de bits. El rango de una posición es cuántos unos hay delante de ella. La selección de un número es dónde está el uno que tiene esos delante.',
  frontera:
    'Con unas cuentas apuntadas cada pocos cientos de bits, el rango no depende de lo que mida el vector. Si los bits cambian, hay que corregir las cuentas de detrás.',
  falsosAmigos: [
    {
      palabra: 'rango',
      idioma: 'es',
      aclaracion:
        'También se llama rango a un intervalo de posiciones, desde una hasta otra. Aquí es una cuenta.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'estructura-sucinta',
      vinculo: 'parte-de',
      explicacion: 'Son las dos operaciones sobre las que se monta casi todo lo demás.',
    },
  ],
  citas: [
    { recurso: 'chambi-lemire-2016-roaring', lugar: '§2, p. 3' },
    { recurso: 'graf-lemire-2020-xor-filters', lugar: '§3.3, p. 7' },
  ],
});
