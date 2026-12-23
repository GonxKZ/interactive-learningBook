import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ats',
  nombre: 'ATS',
  ingles: 'address translation services',
  variantes: ['address translation services', 'servicios de traducción de direcciones'],
  necesidad:
    'Si la CPU y la GPU tienen cada una su [[tabla-de-paginas|tabla de páginas]], ponerlas de acuerdo cuesta un fallo cada vez que una toca lo de la otra.',
  definicion:
    'Servicio con el que un dispositivo pide a la CPU que le traduzca una dirección. En las máquinas de NVIDIA con NVLink-C2C, la GPU lo usa para leer con la tabla de páginas de la CPU, y las dos se reparten la memoria sin fallos.',
  frontera:
    'Lo que se pide con `cudaMalloc` sigue siendo solo de la GPU. Hace falta que el enlace y los dos chips lo admitan.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'tabla-de-paginas',
      vinculo: 'presupone',
      explicacion: 'Es la de la CPU, y sirve para las dos.',
    },
    {
      termino: 'nvlink',
      vinculo: 'presupone',
      explicacion: 'En las máquinas de NVIDIA que lo tienen, los dos chips van unidos por él.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§2.6.2.2.1' },
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§4.1.1.2.1.2' },
  ],
});
