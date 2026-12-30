import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'flyweight',
  nombre: 'Flyweight',
  ingles: 'Flyweight',
  variantes: ['patrón Flyweight', 'peso mosca'],
  necesidad:
    'Hay cientos de miles de objetos casi iguales, y cada uno repite unos datos grandes que son los mismos en todos.',
  definicion:
    'Patrón que guarda una sola vez lo que es común a muchos objetos y deja en cada uno solo lo que cambia. Lo que depende del sitio se le pasa cuando hace falta.',
  frontera:
    'Lo que se comparte no se puede cambiar, porque cambiaría para todos. Si cada objeto necesita modificar su parte, esa parte no se comparte.',
  falsosAmigos: [
    {
      palabra: 'flyweight',
      idioma: 'en',
      aclaracion:
        'Es la categoría más ligera del boxeo. En el patrón, lo ligero es lo que queda en cada objeto.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'patron-de-diseno',
      vinculo: 'es-un',
      explicacion: 'Es el que se ocupa de no repetir memoria.',
    },
  ],
  citas: [
    { recurso: '15_lib_2014_nystrom_gpp_flyweight', lugar: '«The Flyweight Pattern»' },
    { recurso: '16_pap_1993_gamma_helm_johnson_vlissides_design_patterns_ecoop', lugar: '§3.2, p. 6' },
  ],
});
