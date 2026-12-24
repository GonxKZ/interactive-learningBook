import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'anotacion',
  nombre: 'anotación',
  ingles: 'annotation',
  variantes: ['annotation', 'anotaciones'],
  necesidad:
    'Una función que recorre los campos de una clase ve su tipo y su nombre. Que la vida de un jugador vaya de 0 a 100 no está en ninguno de los dos sitios.',
  definicion:
    'Un valor constante que se pega a una declaración con `[[=valor]]`. El compilador lo guarda sin darle ningún significado, y otra parte del programa lo lee con la reflexión.',
  frontera:
    'No es un atributo, aunque se escriba entre los mismos corchetes. Los atributos los entiende el compilador y tienen nombre fijo. Una anotación puede ser de un tipo tuyo.',
  falsosAmigos: [
    {
      palabra: 'annotation',
      idioma: 'en',
      aclaracion:
        'En Java las anotaciones empiezan por `@`, y algunas las entiende el compilador, como `@Override`.',
    },
  ],
  lenguajes: {
    c: { como: 'No existe. Hay atributos, que son para el compilador.' },
    cpp: {
      como: 'Desde C++26. Se leen con `annotations_of`, y el valor se saca con `extract`.',
      codigo: '[[=Entre{0, 100}]] int vida;',
    },
    java: {
      como: 'Son parte del lenguaje, y las que se marquen para ello se pueden leer al ejecutar.',
      codigo: '@Deprecated',
    },
    python: {
      como: 'Se llama así al tipo que se escribe detrás de un parámetro o de una variable. Python lo guarda y no lo comprueba.',
      codigo: 'vida: int = 100',
    },
    rust: {
      como: 'Los atributos auxiliares de una macro `derive` hacen ese papel, y los lee la macro.',
      codigo: '#[serde(rename = "masa")]',
    },
    cuda: { como: 'Depende de la edición de C++ que admita el compilador de CUDA que se use.' },
  },
  vecinos: [
    {
      termino: 'reflexion-estatica',
      vinculo: 'presupone',
      explicacion: 'Sin ella no habría forma de leerlas.',
    },
    {
      termino: 'atributo',
      vinculo: 'se-distingue-de',
      explicacion: 'El atributo le dice algo al compilador. La anotación, a otra parte del mismo programa.',
    },
  ],
  citas: [{ recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§9.13.12 y §21.4.13' }],
});
