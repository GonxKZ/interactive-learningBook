import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'reemplazo-escalar',
  nombre: 'reemplazo escalar',
  ingles: 'scalar replacement',
  variantes: ['scalar replacement', 'scalar replacement of aggregates'],
  necesidad:
    'De un objeto temporal solo interesan sus campos. Crearlo obliga a buscarle sitio en la memoria, escribir una cabecera y dejarle trabajo al recolector.',
  definicion:
    'Cambiar un objeto por una variable para cada uno de sus campos, y no crearlo. Las variables pueden acabar en registros, o desaparecer si nadie las usa.',
  frontera:
    'Hace falta que el objeto no [[analisis-de-escape|escape]]. Un array también se puede cambiar si es pequeño y se sabe siempre qué elemento se pide.',
  falsosAmigos: [
    {
      palabra: 'escalar',
      idioma: 'es',
      aclaracion:
        'Aquí es un nombre, el de un valor que va solo, como un número o una referencia. No tiene que ver con atender a más usuarios.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'analisis-de-escape',
      vinculo: 'presupone',
      explicacion: 'Dice qué objetos se pueden cambiar.',
    },
    {
      termino: 'forma-ssa',
      vinculo: 'presupone',
      explicacion:
        'Con los campos convertidos en variables, el compilador les pone nombres y los trata como a las demás.',
    },
  ],
  citas: [
    { recurso: '09-2019-shipilev-quark-18-scalar-replacement', lugar: '«Theory» y «Observations»' },
    { recurso: '09-2008-kotzmann-et-al-hotspot-client-compiler-taco08', lugar: '§3.1, p. 7:13' },
  ],
});
