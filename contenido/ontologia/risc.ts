import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'risc',
  nombre: 'RISC',
  ingles: 'reduced instruction set computer',
  variantes: ['reduced instruction set computer'],
  necesidad:
    'A finales de los setenta los repertorios no paraban de crecer, los compiladores usaban una parte pequeña y algunas instrucciones complejas eran más lentas que las sencillas a las que sustituían.',
  definicion:
    'Forma de diseñar una [[isa|ISA]] en la que se deja fuera lo que se puede hacer con instrucciones más sencillas sin perder velocidad. En la práctica: instrucciones de longitud fija, muchos registros y la memoria solo se toca con cargas y almacenamientos.',
  frontera:
    'El nombre engaña, porque lo reducido es lo que hace cada instrucción y no cuántas hay. RISC-V, con sus extensiones, tiene cientos, y varias RISC han añadido instrucciones de dos bytes. Tampoco es una etiqueta de rapidez: hay procesadores rápidos y lentos de los dos lados.',
  falsosAmigos: [
    {
      palabra: 'RISC-V',
      idioma: 'en',
      aclaracion: 'Es una ISA concreta, la quinta de las diseñadas en Berkeley. RISC es la idea.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'cisc',
      vinculo: 'alternativa-a',
      explicacion: 'Los dos nombres se pusieron a la vez, en el mismo artículo de 1980.',
    },
  ],
  citas: [
    { recurso: 'patterson-ditzel-1980-case-for-risc', lugar: 'págs. 25 a 33' },
    { recurso: 'riscv-2026-isa-spec', lugar: 'cap. 1, pág. 17' },
  ],
});
