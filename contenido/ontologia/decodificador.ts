import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'decodificador',
  nombre: 'decodificador',
  ingles: 'decoder',
  variantes: ['decodificadores', 'decoder'],
  necesidad:
    'Un número escrito en binario ocupa pocos hilos, pero para poner en marcha una pieza concreta entre muchas hace falta un hilo que sea solo suyo.',
  definicion:
    'Circuito que recibe un número de n cifras y tiene $2^n$ salidas. Pone a 1 la salida que lleva ese número y deja las demás a 0.',
  frontera:
    'Con las entradas quietas hay justo una salida encendida. Mientras cambian puede haber un momento con dos o con ninguna, y quien use esas salidas tiene que contar con ello.',
  falsosAmigos: [
    {
      palabra: 'codificador',
      idioma: 'es',
      aclaracion: 'Hace el camino contrario, de un hilo encendido entre muchos al número que le corresponde.',
    },
    {
      palabra: 'descodificar una instrucción',
      idioma: 'es',
      aclaracion:
        'Un procesador llama así a averiguar qué pide una instrucción. Usa decodificadores como este, y bastante más.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'multiplexor',
      vinculo: 'se-distingue-de',
      explicacion:
        'El decodificador enciende una salida entre muchas. El multiplexor deja pasar una entrada entre muchas.',
    },
    {
      termino: 'tabla-de-verdad',
      vinculo: 'presupone',
      explicacion: 'Cada salida es una fila de la tabla, la que vale 1 solo con esa combinación.',
    },
  ],
  citas: [{ recurso: 'dive-into-systems-2020-c5-cpu', lugar: '§5.5.1' }],
});
