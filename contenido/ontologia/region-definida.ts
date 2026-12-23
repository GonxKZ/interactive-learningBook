import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'region-definida',
  nombre: 'región definida',
  ingles: 'defined region',
  variantes: ['definida', 'consistente pero no definida'],
  necesidad:
    'Después de una escritura hay que saber qué se puede esperar encontrar en ese trozo del archivo, según la copia que se lea.',
  definicion:
    'Parte de un archivo de GFS que se lee igual en todas las copias y en la que está entero lo que alguien escribió.',
  frontera:
    'Leer lo mismo en todas partes no basta. Si dos escriben a la vez en el mismo sitio, las copias son iguales y dentro puede haber una mezcla que no mandó nadie.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'consistencia-eventual',
      vinculo: 'se-distingue-de',
      explicacion:
        'Allí las copias acaban iguales con el tiempo. Aquí, si una escritura falló, se quedan distintas.',
    },
  ],
  citas: [
    {
      recurso: '16_pap_2003_ghemawat_gobioff_leung_google_file_system_sosp',
      lugar: '§2.7.1 y tabla 1, p. 4',
    },
  ],
});
