import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'pcie',
  nombre: 'PCIe',
  ingles: 'PCI Express',
  variantes: ['PCI Express', 'enlace PCIe', 'enlaces PCIe'],
  necesidad:
    'Cuando todos los dispositivos comparten los mismos cables, solo habla uno a la vez, y cuantos más hay, más esperan.',
  definicion:
    'La conexión que une hoy el procesador con la tarjeta gráfica, la de red y los discos rápidos. Cada dispositivo tiene su propio enlace, hecho de uno a dieciséis carriles que se pueden usar en los dos sentidos a la vez.',
  frontera:
    'Decir «PCIe 4.0» no dice cuánto da. Faltan los carriles y el sentido. Una ranura larga puede tener conectados solo ocho, y un enlace parado baja su velocidad hasta que alguien lo usa.',
  falsosAmigos: [
    {
      palabra: 'bus',
      idioma: 'es',
      aclaracion:
        'Se le sigue llamando bus por costumbre, porque sustituyó al bus PCI. En un bus los cables se comparten, y aquí cada enlace une a dos y nada más.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'ancho-de-banda',
      vinculo: 'presupone',
      explicacion: 'El de un enlace sale de multiplicar el ritmo de un carril por el número de carriles.',
    },
    {
      termino: 'dma',
      vinculo: 'se-distingue-de',
      explicacion: 'PCIe es el camino. El DMA es quien lo recorre.',
    },
  ],
  citas: [
    { recurso: '17-2020-nvidia-ampere-a100-whitepaper', lugar: 'pp. 17 y 53' },
    { recurso: '17-2026-nvidia-cuda-best-practices-13-5', lugar: '§10.1, p. 31' },
  ],
});
