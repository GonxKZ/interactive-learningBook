import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'grupo-de-localidad',
  nombre: 'grupo de localidad',
  ingles: 'locality group',
  variantes: ['grupos de localidad', 'locality group'],
  necesidad: 'Quien solo quiere el idioma de cada página no debería tener que leer la página entera.',
  definicion:
    'Familias de columnas de Bigtable que se guardan juntas, en sus propias SSTables, separadas de las de los demás grupos.',
  frontera:
    'Lo elige quien diseña la tabla, y acierta si sabe qué se lee junto. Leer una fila entera pasa a costar un acceso por grupo.',
  falsosAmigos: [
    {
      palabra: 'localidad',
      idioma: 'es',
      aclaracion:
        'La localidad de la memoria es que lo que se usa junto esté cerca. Aquí se dice de antemano qué familias se van a usar juntas.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'sstable',
      vinculo: 'se-implementa-con',
      explicacion: 'Cada grupo tiene las suyas en cada tableta.',
    },
    {
      termino: 'tableta',
      vinculo: 'se-distingue-de',
      explicacion: 'La tableta corta por filas y el grupo por columnas.',
    },
  ],
  citas: [{ recurso: '16_pap_2006_chang_dean_ghemawat_bigtable_osdi', lugar: '§6, p. 6' }],
});
