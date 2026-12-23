import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'plan-de-fft',
  nombre: 'plan de FFT',
  ingles: 'FFT plan',
  variantes: ['plan', 'planes', 'planes de FFT', 'FFT plan'],
  necesidad:
    'Una transformada de Fourier rápida se puede partir de muchas maneras, y la mejor depende del tamaño y de la máquina. Buscarla cuesta más que hacer la transformada.',
  definicion:
    'Lo que una biblioteca de transformadas deja decidido y preparado para un tamaño, un tipo de número y una cantidad de transformadas. Se hace una vez y se ejecuta con todos los datos que se quiera.',
  frontera:
    'No guarda los datos. En cuFFT sí ocupa memoria de la GPU, que es donde deja los resultados intermedios, y cada plan tiene la suya.',
  falsosAmigos: [
    {
      palabra: 'plan',
      idioma: 'es',
      aclaracion:
        'No es una lista de intenciones. Dentro están los kernels compilados y la memoria reservada, listos para lanzarse.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'manejador-de-biblioteca',
      vinculo: 'se-distingue-de',
      explicacion: 'Un manejador no está atado a un tamaño. En cuFFT, el plan hace también su papel.',
    },
  ],
  citas: [{ recurso: '17-2026-nvidia-cufft-13-5', lugar: 'cap. 2 y §2.2' }],
});
