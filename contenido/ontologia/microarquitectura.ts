import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'microarquitectura',
  nombre: 'microarquitectura',
  ingles: 'microarchitecture',
  variantes: ['microarchitecture'],
  necesidad:
    'Dos procesadores con el mismo manual dan los mismos resultados y uno tarda el doble. Hace falta un nombre para lo que los distingue.',
  definicion:
    'La forma en que un procesador concreto cumple su [[isa|ISA]]: qué cachés tiene, cuántas unidades de cálculo, cómo adivina los saltos, en cuántas etapas trabaja. Zen 4 es una microarquitectura; x86-64 es una ISA.',
  frontera:
    'El programa no la ve en sus resultados, pero puede medirla con un cronómetro. Eso basta para que se filtre información de un programa a otro, que es lo que pasó con Spectre.',
  falsosAmigos: [
    {
      palabra: 'arquitectura',
      idioma: 'es',
      aclaracion:
        'La publicidad llama «nueva arquitectura» a lo que casi siempre es una microarquitectura nueva con la ISA de siempre.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'isa',
      vinculo: 'presupone',
      explicacion: 'Se puede hablar de una microarquitectura porque hay una ISA que cumplir.',
    },
    {
      termino: 'microcodigo',
      vinculo: 'se-implementa-con',
      explicacion:
        'Las instrucciones más complicadas las resuelve un programa guardado dentro del procesador.',
    },
  ],
  citas: [
    { recurso: 'cmu-15213-2015-05-machine-basics', lugar: 'diapositiva 11' },
    { recurso: 'agner-fog-2026-microarchitecture', lugar: 'cap. 24' },
  ],
});
