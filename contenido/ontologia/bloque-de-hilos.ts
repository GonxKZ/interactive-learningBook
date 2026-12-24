import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'bloque-de-hilos',
  nombre: 'bloque de hilos',
  ingles: 'thread block',
  variantes: ['bloques de hilos'],
  necesidad:
    'Algunos hilos necesitan pasarse datos y esperarse, y con un millón a la vez no hay hardware que lo permita.',
  definicion:
    'Grupo de hilos que se ejecuta entero en un SM, con todos dentro a la vez. Comparten una memoria pequeña y se pueden esperar en una barrera. En las GPU de ahora son 1024 como mucho.',
  frontera:
    'No puede contar con ningún otro bloque del mismo lanzamiento, porque nadie sabe en qué orden van a entrar.',
  falsosAmigos: [
    {
      palabra: 'bloque',
      idioma: 'es',
      aclaracion:
        'El de memoria que da `malloc`, el básico de un compilador y el de un disco son otras cosas. En estos capítulos, *bloque* a secas es el de hilos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'rejilla',
      vinculo: 'parte-de',
      explicacion: 'Todos los bloques de un lanzamiento forman una.',
    },
    { termino: 'sm', vinculo: 'se-implementa-con', explicacion: 'Es donde se ejecuta, de principio a fin.' },
  ],
  citas: [{ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§1.2.2.1 y §2.1.2.2.1' }],
});
