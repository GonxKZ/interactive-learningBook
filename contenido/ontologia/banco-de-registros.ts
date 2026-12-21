import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'banco-de-registros',
  nombre: 'banco de registros',
  ingles: 'register file',
  variantes: ['bancos de registros', 'register file'],
  necesidad:
    'Con un solo registro, cada cuenta borra la anterior. Con varios hace falta decir de cuál se lee y en cuál se escribe, y hacerlo dentro del mismo ciclo.',
  definicion:
    'Conjunto de registros numerados que comparten entradas y salidas. Unos multiplexores eligen cuáles se leen y un decodificador elige cuál se escribe.',
  frontera:
    'Que sea pequeño es parte de lo que es. Cada registro y cada lectura simultánea de más alargan los cables y añaden multiplexores, así que un banco grande acaba siendo lento. Por encima de cierto tamaño compensa una memoria hecha de [[celda-sram|celdas SRAM]].',
  falsosAmigos: [
    {
      palabra: 'register file',
      idioma: 'en',
      aclaracion:
        'Aquí *file* no es un archivo del disco. Es un fichero en el sentido antiguo, un mueble con cajones.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'multiplexor',
      vinculo: 'se-implementa-con',
      explicacion: 'Hay uno por cada número que se quiera leer a la vez.',
    },
    {
      termino: 'decodificador',
      vinculo: 'se-implementa-con',
      explicacion: 'Convierte el número del registro de destino en un permiso de escritura para él solo.',
    },
  ],
  citas: [{ recurso: 'dive-into-systems-2020-c5-cpu', lugar: '§5.5.2, fig. 4' }],
});
