import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'sass',
  nombre: 'SASS',
  ingles: 'SASS',
  variantes: ['código SASS'],
  necesidad:
    'Para saber qué hace una GPU con un kernel hay que ver sus instrucciones, y las de PTX no son esas.',
  definicion:
    'Las instrucciones que ejecuta una generación concreta de GPU de NVIDIA, escritas para que se puedan leer. Las enseña `cuobjdump -sass`.',
  frontera: 'Cambia de una generación a otra, y NVIDIA da los nombres de las instrucciones y poco más.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    { termino: 'ptx', vinculo: 'se-distingue-de', explicacion: 'Es el paso anterior, que vale para muchas.' },
    { termino: 'kernel', vinculo: 'presupone', explicacion: 'Cada kernel tiene el suyo.' },
  ],
  citas: [{ recurso: '17-2026-nvidia-cuda-binary-utilities-13-5', lugar: '§4.2' }],
});
