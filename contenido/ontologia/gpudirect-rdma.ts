import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'gpudirect-rdma',
  nombre: 'GPUDirect RDMA',
  ingles: 'GPUDirect RDMA',
  variantes: ['GPUDirect'],
  necesidad:
    'Un dato que va de la GPU a la red pasaba antes por la memoria de la CPU. Son dos viajes por el bus y una copia que no sirve para nada.',
  definicion:
    'Manera de que otro dispositivo PCI Express, como una tarjeta de red, lea y escriba en la memoria de la GPU sin pasar por la de la CPU.',
  frontera:
    'Los dos dispositivos tienen que colgar del mismo complejo raíz de PCI Express. Está en las tarjetas profesionales y hace falta que el controlador del otro dispositivo lo admita.',
  falsosAmigos: [
    {
      palabra: 'RDMA',
      idioma: 'en',
      aclaracion:
        'Es acceso directo a la memoria de otra máquina por la red. GPUDirect RDMA se ocupa del tramo entre la tarjeta de red y la GPU.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'pcie',
      vinculo: 'presupone',
      explicacion: 'Se hace con lecturas y escrituras de PCI Express corrientes.',
    },
    {
      termino: 'memoria-fijada',
      vinculo: 'presupone',
      explicacion:
        'El controlador de NVIDIA fija las páginas de la GPU, como el sistema operativo fija las de la RAM.',
    },
  ],
  citas: [{ recurso: '17-2026-nvidia-gpudirect-rdma-13-5', lugar: '§§1.1 a 1.3' }],
});
