import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'instantanea-al-inicio',
  nombre: 'instantánea al inicio',
  ingles: 'snapshot at the beginning',
  variantes: ['snapshot at the beginning', 'SATB', 'barrera de borrado'],
  necesidad:
    'Mientras se marca, el programa quita la única referencia por la que el recolector iba a llegar a un objeto que él sigue usando.',
  definicion:
    'Manera de marcar con el programa en marcha en la que este avisa de cada referencia antes de pisarla. Acaba marcado todo lo que se alcanzaba al empezar.',
  frontera: 'También se queda lo que muere durante el marcado. Se recoge en el ciclo siguiente.',
  falsosAmigos: [
    {
      palabra: 'instantánea',
      idioma: 'es',
      aclaracion:
        'Es como si el recolector trabajara sobre una foto, y la foto se va guardando a trozos, según se pisa lo que había.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'marcado-tricolor',
      vinculo: 'presupone',
      explicacion: 'Usa los tres colores, y deja que un negro apunte a un blanco si queda otro camino.',
    },
  ],
  citas: [
    { recurso: '09-1992-wilson-uniprocessor-garbage-collection-techniques', lugar: '§3.3.1, p. 20' },
    { recurso: '09-2023-jep-439-generational-zgc', lugar: '«SATB marking barriers»' },
  ],
});
