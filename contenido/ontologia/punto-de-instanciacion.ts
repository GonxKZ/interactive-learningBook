import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'punto-de-instanciacion',
  nombre: 'punto de instanciación',
  ingles: 'point of instantiation',
  variantes: ['puntos de instanciación'],
  necesidad:
    'Una instancia usa nombres que quizá se declararon después de la plantilla. Hay que saber desde qué sitio del archivo se mira.',
  definicion:
    'El lugar del archivo en el que se considera escrita una instancia. Para una función, justo detrás de la declaración que la usa. Para una clase, justo delante.',
  frontera:
    'Una función tiene además otro al final del archivo. Si en los dos sitios significara cosas distintas, el programa estaría mal y nadie estaría obligado a decirlo.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [{ termino: 'instanciacion', vinculo: 'presupone', explicacion: 'Es dónde ocurre.' }],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.8.4.1' }],
});
