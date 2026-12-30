import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'triton',
  nombre: 'Triton',
  ingles: 'Triton',
  variantes: [],
  necesidad:
    'Una operación que no está en ninguna biblioteca va lenta si no la escribe un experto en la GPU, y quien inventa redes neuronales no suele serlo.',
  definicion:
    'Un lenguaje dentro de Python, con su compilador, en el que se escribe lo que hace un bloque con teselas enteras. El compilador reparte cada tesela entre los hilos, elige qué va a la memoria compartida y pone las barreras.',
  frontera:
    'La GPU no ejecuta Python. La función se traduce a código de la tarjeta la primera vez que se llama.',
  falsosAmigos: [
    {
      palabra: 'Triton Inference Server',
      idioma: 'en',
      aclaracion:
        'Es otro programa, de NVIDIA, que sirve modelos ya entrenados por la red. Solo comparten el nombre.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'barrera-de-bloque',
      vinculo: 'se-distingue-de',
      explicacion: 'En CUDA la pones tú. En Triton no existe, y la escribe el compilador donde hace falta.',
    },
  ],
  citas: [
    { recurso: '17-2019-tillet-kung-cox-triton-mapl', lugar: 'págs. 1 a 6' },
    { recurso: '17-2026-openai-triton-overview', lugar: '«Triton»' },
  ],
});
