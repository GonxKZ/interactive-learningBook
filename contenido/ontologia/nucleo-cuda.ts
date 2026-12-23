import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'nucleo-cuda',
  nombre: 'núcleo CUDA',
  ingles: 'CUDA core',
  variantes: ['núcleos CUDA', 'CUDA core', 'CUDA cores'],
  necesidad:
    'NVIDIA necesitaba un número para comparar sus GPU entre sí, y contó las unidades que hacen cuentas.',
  definicion:
    'Unidad de un [[sm|SM]] que hace operaciones de coma flotante de 32 bits. En Ada, la mitad de ellas hace también las de enteros.',
  frontera:
    'No lee instrucciones, no tiene un programa propio ni decide nada. Trabaja para el planificador de su partición, y el número no sirve para comparar con los núcleos de una CPU.',
  falsosAmigos: [
    {
      palabra: 'núcleo',
      idioma: 'es',
      aclaracion:
        'El de una CPU busca sus instrucciones y las ejecuta por su cuenta. Lo que más se le parece en una GPU es el SM entero.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'sm', vinculo: 'presupone', explicacion: 'Es quien le dice qué cuenta tiene que hacer.' },
  ],
  citas: [{ recurso: '17-2022-nvidia-ada-lovelace-whitepaper', lugar: 'págs. 8 y 10' }],
});
