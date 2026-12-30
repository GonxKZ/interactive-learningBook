import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'coherencia-de-rasgos',
  nombre: 'coherencia',
  ingles: 'coherence',
  variantes: ['coherencia de rasgos', 'regla del huérfano', 'orphan rule', 'trait coherence'],
  necesidad:
    'Si dos bibliotecas pudieran decir cada una cómo se escribe un `Vec<u8>`, un programa que usara las dos no sabría a cuál hacer caso.',
  definicion:
    'Regla por la que, para un [[rasgo]] y un tipo, hay como mucho una implementación en todo el programa. Se consigue exigiendo que el rasgo o alguno de los tipos sea de quien la escribe, y prohibiendo las que se solapan.',
  frontera:
    'No impide tener dos comportamientos para lo mismo. Para eso se envuelve el valor en un tipo propio, que puede tener su implementación.',
  falsosAmigos: [
    {
      palabra: 'coherencia',
      idioma: 'es',
      aclaracion:
        'La coherencia de caché es que varios núcleos vean el mismo dato. Aquí es que todo el programa vea la misma implementación.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No hay implementaciones que elegir.' },
    cpp: {
      noExiste:
        'Dos archivos pueden especializar la misma plantilla de dos maneras. Está prohibido, y el compilador no tiene que avisar.',
    },
    java: { como: 'No puede ocurrir, porque las interfaces de una clase se escriben en la propia clase.' },
    python: { noExiste: 'Se puede cambiar un método de una clase ajena, y gana el último.' },
    rust: { como: 'Lo comprueba el compilador, con los errores E0117 y E0119.' },
    cuda: { noExiste: 'Es C++, y nadie avisa.' },
  },
  vecinos: [{ termino: 'rasgo', vinculo: 'presupone', explicacion: 'Habla de sus implementaciones.' }],
  citas: [
    {
      recurso: '10-2026-the-rust-reference-print',
      lugar: '«Trait implementation coherence» y «Orphan rules»',
    },
  ],
});
