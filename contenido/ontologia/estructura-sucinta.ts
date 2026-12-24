import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'estructura-sucinta',
  nombre: 'estructura sucinta',
  ingles: 'succinct data structure',
  variantes: ['estructuras sucintas', 'estructura de datos sucinta'],
  necesidad: 'Comprimir los datos los deja en poco sitio, pero para preguntar algo hay que descomprimirlos.',
  definicion:
    'La que guarda los datos en casi los mismos bits que harían falta como mínimo y contesta sobre ellos sin descomprimir nada. Lo que se añade para contestar deprisa es una parte pequeña.',
  frontera: 'Contesta siempre bien, a diferencia de un filtro. Suele estar hecha para datos que no cambian.',
  falsosAmigos: [
    {
      palabra: 'succinct',
      idioma: 'en',
      aclaracion: 'No quiere decir que tenga pocas funciones. Se refiere a lo que ocupa.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'rango-y-seleccion',
      vinculo: 'se-implementa-con',
      explicacion: 'Casi todas acaban siendo vectores de bits en los que se cuentan unos.',
    },
  ],
  citas: [{ recurso: 'ferragina-manzini-2000-fmindex', lugar: 'p. 1' }],
});
