import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'excepcion-precisa',
  nombre: 'excepción precisa',
  ingles: 'precise exception',
  variantes: ['precise exception', 'excepciones precisas', 'interrupción precisa'],
  necesidad:
    'Si al fallar una instrucción ya se han ejecutado algunas de las que iban detrás, el sistema operativo no puede arreglar el problema y repetirla sin riesgo de hacer dos veces lo demás.',
  definicion:
    'Se dice de una [[excepcion-del-procesador|excepción del procesador]] cuando, al atenderla, todas las instrucciones anteriores a la que falló han terminado y ninguna de las posteriores ha cambiado nada que el programa pueda ver en los registros o en la memoria.',
  frontera:
    'Es una promesa sobre el resultado. El núcleo puede haber ejecutado las posteriores, siempre que lo deshaga, y eso puede dejar huellas donde la promesa no llega, como las cachés.',
  falsosAmigos: [
    {
      palabra: 'exacta',
      idioma: 'es',
      aclaracion:
        'No se refiere a que el aviso diga con detalle qué ha pasado. Lo preciso es el punto del programa en el que se para.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'retiro',
      vinculo: 'se-implementa-con',
      explicacion: 'Como se retira en orden, basta con esperar a que le toque a la instrucción que falló.',
    },
    {
      termino: 'bufer-de-reordenacion',
      vinculo: 'se-implementa-con',
      explicacion: 'Guarda cuáles van delante y cuáles detrás.',
    },
  ],
  citas: [{ recurso: 'mutlu-eth-2021-lec15b-ooo', lugar: 'diap. 15' }],
});
