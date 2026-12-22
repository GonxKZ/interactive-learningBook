import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'bit-banding',
  nombre: '*bit-banding*',
  ingles: 'bit-banding',
  variantes: ['bit-band', 'bit banding'],
  necesidad:
    'Para cambiar un bit hay que leer la palabra, cambiarlo y escribirla entera. Si una interrupción toca otro bit de la misma palabra entre la lectura y la escritura, su cambio se pierde.',
  definicion:
    'Mecanismo de los Cortex-M3 y M4 que da a cada bit de dos zonas de un megabyte una palabra propia en otra parte del mapa, su alias. Escribir en el alias cambia solo ese bit.',
  frontera:
    'La palabra se sigue leyendo, cambiando y escribiendo, pero lo hace el hardware con una sola instrucción del programa. Es opcional, solo cubre el primer megabyte de la SRAM y el primero de los periféricos, y de la palabra que se escribe en el alias solo cuenta el bit 0.',
  falsosAmigos: [
    {
      palabra: 'bit-banging',
      idioma: 'en',
      aclaracion:
        'Se escribe casi igual y es otra cosa: mover un pin a mano, con instrucciones, para imitar un protocolo de comunicación que el chip no trae hecho.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'mascara-de-bits',
      vinculo: 'alternativa-a',
      explicacion:
        'Con una máscara se cambian varios bits a la vez en un registro y hay que escribir la palabra entera. Con el alias se cambia uno, sin leer nada antes.',
    },
    {
      termino: 'mapa-de-direcciones-fisicas',
      vinculo: 'presupone',
      explicacion: 'Las dos zonas y sus dos alias están en direcciones fijas del mapa.',
    },
  ],
  citas: [
    { recurso: 'arm-2010-cortex-m4-dgug', lugar: '§2.2.5, pp. 2-16 y 2-17' },
    { recurso: 'st-2020-pm0214-stm32-cortex-m4', lugar: '§2.2.5, pp. 32-33' },
  ],
});
