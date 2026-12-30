import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'memoria-compartida-distribuida',
  nombre: 'memoria compartida distribuida',
  ingles: 'distributed shared memory',
  variantes: ['DSMEM'],
  necesidad:
    'Dos bloques que necesitan pasarse datos solo tienen la memoria global, y para eso hay que salir del SM y volver a entrar.',
  definicion:
    'En Hopper, la memoria compartida de todos los bloques de un clúster, vista por cualquiera de ellos. Un hilo puede leer y escribir en la de un bloque que está en otro SM.',
  frontera:
    'Solo llega a los bloques del mismo clúster, que se lanzan juntos. Sigue siendo de cada bloque, y si uno termina, lo suyo deja de existir.',
  falsosAmigos: [
    {
      palabra: 'memoria compartida distribuida',
      idioma: 'es',
      aclaracion:
        'En los superordenadores es una técnica para que muchas máquinas parezcan compartir la RAM. Aquí todo pasa dentro de un chip.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'memoria-compartida-de-bloque',
      vinculo: 'es-un',
      explicacion: 'Son las de varios bloques, con direcciones para todos.',
    },
    {
      termino: 'barrera-de-bloque',
      vinculo: 'se-distingue-de',
      explicacion: 'Entre los bloques de un clúster hace falta otra barrera, la del clúster.',
    },
  ],
  citas: [
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§2.1.10' },
    { recurso: '17-2022-choquette-hopper-in-depth', lugar: '§Distributed shared memory' },
  ],
});
