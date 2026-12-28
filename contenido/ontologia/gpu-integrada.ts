import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'gpu-integrada',
  nombre: 'GPU integrada',
  ingles: 'integrated GPU',
  variantes: ['integrada', 'iGPU', 'GPU integradas'],
  necesidad:
    'Un ordenador necesita dibujar la pantalla, y ponerle una tarjeta con su propia memoria cuesta dinero, sitio y batería.',
  definicion:
    'La que usa la memoria de la CPU en vez de tener una suya. Casi siempre está en el mismo chip que ella.',
  frontera:
    'Aunque la memoria sea la misma, el sistema puede apartarle un trozo y contarlo como suyo. Y que no haya cable en medio no quita que un programa haga copias, si se escribió para una discreta.',
  falsosAmigos: [
    {
      palabra: 'gráfica integrada',
      idioma: 'es',
      aclaracion:
        'Se usa como sinónimo de lenta. En los superordenadores con el MI300A, la GPU y la CPU comparten 128 GB de HBM3.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'gpu-discreta',
      vinculo: 'se-distingue-de',
      explicacion: 'Esa tiene su propia memoria, y los datos tienen que llegar a ella.',
    },
  ],
  citas: [{ recurso: '17-2023-amd-cdna3-mi300-whitepaper', lugar: 'págs. 3 y 11' }],
});
