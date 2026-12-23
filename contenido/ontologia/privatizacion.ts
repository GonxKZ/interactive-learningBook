import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'privatizacion',
  nombre: 'privatización',
  ingles: 'privatization',
  variantes: ['privatizar', 'copia privada'],
  necesidad:
    'Muchos hilos suman en unos pocos sitios, y cada suma espera a que acabe la anterior sobre el mismo sitio.',
  definicion:
    'Dar a cada hilo o a cada grupo su propia copia de lo que se comparte, trabajar en ella sin molestar a nadie y juntar todas las copias al final.',
  frontera:
    'Hace falta que juntar los trozos dé lo mismo que haberlo hecho de una vez, como pasa al sumar enteros. Cuesta la memoria de todas las copias y el trabajo de reunirlas.',
  falsosAmigos: [
    {
      palabra: 'privatización',
      idioma: 'es',
      aclaracion:
        'No tiene que ver con `private` en C++ ni con quién puede ver una variable. Se trata de que cada uno tenga la suya.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'memoria-compartida-de-bloque',
      vinculo: 'presupone',
      explicacion: 'En la GPU la copia suele ser una por bloque, y ahí es donde se guarda.',
    },
    {
      termino: 'operacion-atomica',
      vinculo: 'alternativa-a',
      explicacion:
        'Con una copia por bloque quedan muy pocos atómicos sobre la memoria de todos. Con una por hilo solo hacen falta al juntar.',
    },
  ],
  citas: [{ recurso: '17-2023-cmu-15418-lec08-perf2', lugar: 'pág. 60' }],
});
