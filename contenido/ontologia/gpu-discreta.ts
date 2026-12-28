import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'gpu-discreta',
  nombre: 'GPU discreta',
  ingles: 'discrete GPU',
  variantes: ['discreta', 'tarjeta gráfica dedicada', 'GPU dedicada', 'GPU discretas'],
  necesidad:
    'La memoria de un ordenador corriente da menos bytes por segundo de los que una GPU grande puede gastar.',
  definicion:
    'La que tiene su propia memoria, separada de la de la CPU. Entre las dos hay un cable, que suele ser PCIe.',
  frontera:
    'Discreta quiere decir aparte. En un portátil va soldada en la misma placa, y sigue siendo discreta porque su memoria es otra.',
  falsosAmigos: [
    {
      palabra: 'discreto',
      idioma: 'es',
      aclaracion: 'En matemáticas es lo contrario de continuo. Aquí viene del inglés *discrete*, separado.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'gpu-integrada',
      vinculo: 'se-distingue-de',
      explicacion: 'Esa usa la memoria de la CPU, y se ahorra el viaje.',
    },
    { termino: 'memoria-global', vinculo: 'presupone', explicacion: 'Su memoria global está en la tarjeta.' },
  ],
  citas: [{ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§1.2.3.1' }],
});
