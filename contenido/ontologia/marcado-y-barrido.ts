import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'marcado-y-barrido',
  nombre: 'marcado y barrido',
  ingles: 'mark-sweep',
  variantes: ['marcar y barrer', 'mark and sweep', 'mark-and-sweep', 'mark-sweep'],
  necesidad: 'Hay que separar lo que se puede alcanzar de lo que no, y volver a usar el sitio de lo segundo.',
  definicion:
    'Seguir todas las referencias desde las raíces dejando una marca en cada objeto al que se llega, y recorrer después la memoria entera para quedarse con el sitio de los que no la tienen.',
  frontera: 'Los objetos no se mueven. El sitio que queda libre está repartido entre los que siguen.',
  falsosAmigos: [
    {
      palabra: 'barrer',
      idioma: 'es',
      aclaracion:
        'La fase de barrido no visita la basura para limpiarla. Mira todos los objetos y a los que tienen marca se la quita.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'alcanzabilidad', vinculo: 'presupone', explicacion: 'Marcar es calcularla.' },
    {
      termino: 'marcado-tricolor',
      vinculo: 'se-implementa-con',
      explicacion: 'Sirve para no perderse mientras se marca.',
    },
    { termino: 'recoleccion-de-basura', vinculo: 'es-un', explicacion: 'Es el primero que se publicó.' },
  ],
  citas: [
    { recurso: '05-1960-mccarthy-recursive-functions-symbolic-expressions', lugar: '§4.c, pp. 26 y 27' },
    { recurso: '09-1992-wilson-uniprocessor-garbage-collection-techniques', lugar: '§2.2, p. 9' },
  ],
});
