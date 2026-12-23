import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'formato-columnar',
  nombre: 'formato columnar',
  ingles: 'columnar format',
  variantes: ['formatos columnares', 'por columnas', 'columnar'],
  necesidad: 'Se quiere sumar un campo de un millón de registros sin pasar por los demás.',
  definicion:
    'Formato en el que van seguidos todos los valores de un campo, después todos los del siguiente, y así. Cada columna es un array.',
  frontera:
    'Cuesta más juntar un registro entero, que queda repartido en tantos sitios como campos tiene. Y no se puede añadir uno al final sin mover las demás columnas, así que se escribe por lotes.',
  falsosAmigos: [
    {
      palabra: 'columna',
      idioma: 'es',
      aclaracion:
        'La base de datos sigue enseñando filas. Lo que va por columnas es cómo están colocados los bytes.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'localidad',
      vinculo: 'presupone',
      explicacion: 'Se gana porque lo que se va a leer a continuación está al lado.',
    },
  ],
  citas: [
    { recurso: '16_esp_2026_apache_arrow_columnar_memory_ipc_format', lugar: '«Physical Memory Layout»' },
  ],
});
