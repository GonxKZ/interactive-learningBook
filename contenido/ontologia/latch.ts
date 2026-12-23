import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'latch',
  nombre: 'latch',
  ingles: 'latch',
  variantes: ['latches', 'latch D', 'latch transparente'],
  necesidad:
    'Con los mandos de poner y de quitar hay que saber de antemano qué bit se quiere guardar. Lo cómodo es dar el bit por un cable, sin mirarlo, y decir por otro cuándo se guarda.',
  definicion:
    'Circuito que guarda un bit y tiene dos entradas, un dato y un permiso. Mientras hay permiso, su salida copia el dato; cuando se le retira, se queda con lo último que copió.',
  frontera:
    'Con el permiso puesto no guarda nada, porque se comporta como un cable. Si su salida vuelve a su entrada a través de otras puertas, el resultado puede dar varias vueltas en un solo permiso.',
  falsosAmigos: [
    {
      palabra: 'cerrojo',
      idioma: 'es',
      aclaracion:
        'En programación concurrente, un cerrojo (*lock*) impide que dos hilos entren a la vez en el mismo sitio. Un latch no impide el paso a nadie, solo recuerda un bit.',
    },
    {
      palabra: 'latch',
      idioma: 'en',
      aclaracion:
        'En las bases de datos se llama *latch* a un cerrojo que dura muy poco y protege una página en memoria. Y `std::latch`, en C++, es una cuenta atrás en la que se esperan varios hilos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'biestable',
      vinculo: 'se-implementa-con',
      explicacion: 'Dentro hay un biestable SR con dos puertas delante que le pulsan los mandos.',
    },
  ],
  citas: [{ recurso: 'valvano-2014-ebook-c04-digital-logic', lugar: '§4.3 y tabla 4.3' }],
});
