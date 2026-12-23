import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'persistencia-en-l2',
  nombre: 'persistencia en la L2',
  ingles: 'L2 persistence',
  variantes: ['L2 cache set-aside', 'ventana de acceso', 'access policy window'],
  necesidad:
    'Una tabla que se usa muchas veces cabe en la L2, pero entre uso y uso pasan otros datos que solo se leen una vez y la echan.',
  definicion:
    'Apartar una parte de la L2 para los datos de un trozo de la memoria global que el programa señala. Los demás solo pueden usar esa parte mientras está libre.',
  frontera:
    'El hardware lo toma como una preferencia, y si lo señalado no cabe en lo apartado se echa a sí mismo. Mientras dura, los demás datos tienen menos L2.',
  falsosAmigos: [
    {
      palabra: 'persistente',
      idioma: 'es',
      aclaracion:
        'En una base de datos quiere decir que sobrevive a un apagón. Aquí, que aguanta más tiempo en la caché.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'politica-de-reemplazo',
      vinculo: 'presupone',
      explicacion: 'Cambia a quién le toca salir cuando la L2 está llena.',
    },
    {
      termino: 'memoria-global',
      vinculo: 'presupone',
      explicacion: 'Lo que se señala son direcciones de la memoria global. El kernel no cambia.',
    },
  ],
  citas: [{ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§4.15' }],
});
