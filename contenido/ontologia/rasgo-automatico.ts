import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'rasgo-automatico',
  nombre: 'rasgo automático',
  ingles: 'auto trait',
  variantes: ['rasgos automáticos', 'auto trait', 'auto traits'],
  necesidad:
    'Si hubiera que escribir en cada tipo que se puede mandar a otro hilo, alguien se olvidaría, o lo pondría donde no toca.',
  definicion:
    'Un [[rasgo]] que el compilador implementa por su cuenta. Un tipo lo tiene si lo tienen todos sus campos. Los más conocidos son [[send|Send]] y [[sync|Sync]].',
  frontera:
    'Se puede escribir a mano, con `unsafe impl`, y entonces el compilador se lo cree. También se puede perder, con meter un solo campo que no lo tenga.',
  falsosAmigos: [
    {
      palabra: 'automático',
      idioma: 'es',
      aclaracion: 'No quiere decir que se ejecute nada solo. Se decide al compilar.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No hay rasgos.' },
    cpp: {
      como: 'Lo más parecido son las preguntas de `<type_traits>`, como `is_trivially_copyable`, que el compilador contesta mirando los miembros.',
    },
    java: { noExiste: 'Las interfaces se declaran a mano.' },
    python: { noExiste: 'Los protocolos se cumplen al ejecutar.' },
    rust: {
      como: 'Lo implementa el compilador. Quien lo escribe a mano hace una promesa.',
      codigo: 'unsafe impl Send for Imagen {}',
    },
    cuda: { noExiste: 'Es C++.' },
  },
  vecinos: [{ termino: 'rasgo', vinculo: 'es-un', explicacion: 'Es uno que no hace falta implementar.' }],
  citas: [{ recurso: '10-2023-bos-basics', lugar: '«Thread Safety: Send and Sync»' }],
});
