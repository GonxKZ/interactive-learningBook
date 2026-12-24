import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ptx',
  nombre: 'PTX',
  ingles: 'Parallel Thread Execution',
  variantes: ['código PTX'],
  necesidad:
    'Las instrucciones cambian con cada generación de GPU, y un programa ya compilado tiene que poder funcionar en las que vengan después.',
  definicion:
    'Ensamblador de una GPU que no existe. `nvcc` pasa por él, y de ahí se saca el código de cada tarjeta, al compilar o cuando se carga el programa.',
  frontera:
    'Leerlo no dice qué se ejecuta de verdad. Tiene todos los registros que quiera, y quien traduce quita, junta y cambia de orden.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    { termino: 'sass', vinculo: 'se-distingue-de', explicacion: 'Ese sí es el de una tarjeta de verdad.' },
  ],
  citas: [{ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§1.3.3' }],
});
