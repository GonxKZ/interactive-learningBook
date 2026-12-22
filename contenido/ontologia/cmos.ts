import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'cmos',
  nombre: 'CMOS',
  ingles: 'complementary metal-oxide-semiconductor (CMOS)',
  variantes: ['complementary metal-oxide-semiconductor'],
  necesidad:
    'Una puerta hecha con un solo transistor y una resistencia gasta corriente todo el tiempo que su salida está a 0. Con miles de millones de puertas quietas, el chip se quemaría sin estar haciendo nada.',
  definicion:
    'Forma de construir puertas con los dos tipos de transistor. Los pMOS unen la salida con la alimentación y los nMOS la unen con tierra, colocados de manera que, con ceros y unos en las entradas, conduce siempre uno de los dos grupos y el otro está cortado.',
  frontera:
    'Que en reposo no gaste vale para el interruptor ideal. Los transistores cortados dejan escapar algo de corriente, y si una entrada se queda a media tensión los dos grupos conducen a la vez. Tampoco todo lo que hay en un chip CMOS son puertas complementarias: una celda de memoria dinámica guarda su bit en un condensador.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'transistor',
      vinculo: 'presupone',
      explicacion: 'Aprovecha que hay dos tipos de transistor que hacen lo contrario con la misma tensión.',
    },
    {
      termino: 'puerta-logica',
      vinculo: 'se-distingue-de',
      explicacion:
        'Una puerta lógica dice qué se calcula y CMOS dice con qué. Una NAND puede hacerse también con relés, y Shannon razonaba con ellos.',
    },
  ],
  citas: [
    { recurso: 'valvano-2014-ebook-c04-digital-logic', lugar: '§4.2' },
    { recurso: '17-2025-eijkhout-intro-hpc-vol1', lugar: '§1.7.1' },
  ],
});
