import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'nvlink',
  nombre: 'NVLink',
  ingles: 'NVLink',
  variantes: ['NVLink-C2C'],
  necesidad:
    'PCIe va a unas decenas de GB/s, y la memoria de una GPU, a cientos o a miles. Con varias GPU trabajando juntas, lo que se pasan de una a otra es lo que más tarda.',
  definicion:
    'Conexión de NVIDIA entre GPU, y en algunas máquinas entre la GPU y la CPU, bastante más ancha que PCIe.',
  frontera: 'Hace falta una tarjeta y una placa que la tengan. Los portátiles no la llevan.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'pcie',
      vinculo: 'se-distingue-de',
      explicacion: 'Hace el mismo papel, y no sirve para otros dispositivos.',
    },
  ],
  citas: [
    { recurso: '17-2016-nvidia-pascal-gp100-whitepaper', lugar: 'pág. 20' },
    { recurso: '17-2020-nvidia-ampere-a100-whitepaper', lugar: 'pág. 52' },
  ],
});
