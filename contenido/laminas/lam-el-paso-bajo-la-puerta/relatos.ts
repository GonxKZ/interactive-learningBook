/**
 * Lo que se lee de cada pieza. Los voltios salen de repartir la carga entre el vaso y un cable en el que cabe diez veces
 * más, y se pueden rehacer: (1 × 1,5 + 10 × 0,75) / 11.
 */
import type { Relato } from '#dominio/anatomia/relato.ts';

/** Las obras, por el nombre corto con el que se citan aquí. */
export const OBRAS: Readonly<Record<string, string>> = {
  drepper: 'drepper-2007-memory',
  salp: 'kim-mutlu-2012-salp-dram',
  rowhammer: 'kim-mutlu-2014-rowhammer',
  valvano: 'valvano-2014-ebook-c04-digital-logic',
};

export const RELATOS: Readonly<Record<string, Relato>> = {
  puerta: {
    apartados: [
      {
        parrafos: [
          'Decide si el [vaso](vaso) está abierto o cerrado sin moverse y sin tocar el cristal. Cuando tiene tensión, tira de los electrones desde fuera, a través del [óxido](oxido), igual que un imán tira de un clavo al otro lado de un papel, y el transistor deja pasar. Cuando se le quita, no.{valvano §4.2}',
        ],
      },
      {
        titulo: 'Tiene que estar más alta que el vaso lleno',
        parrafos: [
          'El camino solo existe mientras la puerta esté bastante por encima de lo que une. Cuánto es bastante depende del transistor, y en el capítulo «Del interruptor a la puerta» se pone un ejemplo redondo, 0,7 voltios. Con la puerta a 1,5, por tanto, [el vaso dejaría de llenarse al llegar a 0,8](caso:puerta-corta), y para que eso no pase el chip fabrica por dentro una tensión mayor solo para ella.{salp figura 4, p. 3}',
        ],
      },
      {
        titulo: 'Con cero se cierra casi del todo',
        parrafos: [
          'El camino se deshace y cada electrón se queda en su lado. Lo de casi es porque [algo se cuela siempre](caso:cerrado-gotea).',
        ],
      },
      {
        titulo: 'Un nombre que se usa para dos cosas',
        parrafos: [
          'También se llaman puertas los circuitos que hacen la Y o la O. Están hechos con varios transistores como este, y cada uno lleva la suya.',
        ],
      },
    ],
  },

  'linea-de-palabra': {
    apartados: [
      {
        parrafos: [
          'El cable de la fila 7935, que sigue hacia atrás y hacia delante. Donde pasa por encima del cristal hace de [puerta](puerta), y como pasa 8192 veces, subirlo es [abrir los 8192 vasos](caso:abrir) de golpe.{rowhammer §2.2, p. 2}',
        ],
      },
      {
        titulo: 'El último vaso se abre un poco más tarde',
        parrafos: [
          'Es un cable muy largo y muy fino, y cada puerta que cuelga de él es un pequeño depósito que hay que cargar, así que la tensión llega antes al principio que al final. Parte de los 13,75 nanosegundos que se esperan antes de leer se van en esto.',
        ],
      },
      {
        titulo: 'Al bajar, lo que haya se queda',
        parrafos: [
          'La tensión tarda también en irse, y se cierran en el mismo orden, el último un poco después que el primero. Cada uno se queda como esté, así que si la línea baja antes de que se hayan rellenado, a medias se quedan.',
        ],
      },
    ],
  },

  oxido: {
    apartados: [
      {
        parrafos: [
          'Un aislante, como el plástico que cubre un cable, solo que muy fino, porque cuanto más cerca esté la [puerta](puerta) del cristal, con más fuerza tira.',
        ],
      },
      {
        titulo: 'Pasa el tirón y no pasa la carga',
        parrafos: [
          'Es lo que hace que abrir un vaso no lo gaste. Por la puerta no sale nada de lo que hay dentro, y para tenerla abierta tampoco hay que estar metiendo corriente.',
        ],
      },
      {
        titulo: 'Ni más fino ni más grueso',
        parrafos: [
          'Demasiado fino, los electrones empezarían a atravesarlo y el vaso tendría otra [fuga](caso:cerrado-gotea). Demasiado grueso, la puerta tiraría sin fuerza y no llegaría a formar el [camino](canal).',
        ],
      },
    ],
  },

  canal: {
    apartados: [
      {
        parrafos: [
          'Un grifo de los de casa tiene dentro una pieza que tapa el agujero y se aparta. Aquí el agujero no está hecho. [Lo forman los propios electrones](caso:abrir) cuando la [puerta](puerta) los llama, y desaparece cuando deja de llamarlos.',
        ],
      },
      {
        titulo: 'Empieza por los dos lados',
        parrafos: [
          'En el trozo de cristal de en medio casi no hay electrones sueltos. Vienen de las [orillas](orillas), que tienen de sobra, y avanzan por la superficie desde una y desde otra, de modo que hasta que no se encuentran en el centro no hay paso.',
        ],
      },
      {
        titulo: 'Se cruza en los dos sentidos',
        parrafos: [
          'Si el vaso está más alto que el cable, el nivel baja en el vaso, y si está más bajo, [sube](caso:guardaba-un-cero). El camino no sabe de unos ni de ceros. Junta dos sitios mientras la [puerta](puerta) esté alta. Lo primero que hacen es igualarse, y cuando después el cable suba o baje del todo, por ese mismo camino volverá a llenarse o a vaciarse el vaso.',
        ],
      },
      {
        titulo: 'Puede cortarse antes de tiempo',
        parrafos: [
          'Según se llena el vaso, la puerta le saca menos ventaja. Si no le saca bastante, los electrones de ese lado se sueltan y [el paso se cierra solo](caso:puerta-corta), con el vaso a medio llenar.',
        ],
      },
    ],
  },

  cristal: {
    apartados: [
      {
        parrafos: [
          'Silicio, el mismo elemento que hay en la arena, purificado y crecido en un solo cristal. Sus átomos están en filas que se repiten cada 0,543 nanómetros, y así de una punta a otra del chip. Las bolas de la cara cortada son esos átomos, dibujados mucho mayores.',
        ],
      },
      {
        titulo: 'Conduce solo cuando se le pide',
        parrafos: [
          'Un metal conduce siempre y un vidrio no conduce nunca, y con ninguno de los dos se puede hacer un grifo. El silicio está en medio: por sí solo apenas deja pasar nada, y con un tirón desde fuera, [sí](caso:abrir). Además, si se calienta con oxígeno le crece encima su propio aislante, que es el [óxido](oxido) que hace falta.',
        ],
      },
      {
        titulo: 'Un átomo fuera de su sitio ya estorba',
        parrafos: [
          'O uno de otra cosa donde no toca. Para los electrones es un escalón, en el que alguno se queda enganchado y por el que alguno se escapa, y el [vaso](vaso) de ese transistor pierde antes que los demás.',
        ],
      },
    ],
  },

  orillas: {
    apartados: [
      {
        parrafos: [
          'Dos zonas del [cristal](cristal) en las que, al fabricarlo, se han metido unos pocos átomos de otro elemento que trae un electrón de más, y por las que la corriente pasa bien. En una se apoya el [vaso](vaso) y en la otra, el [cable](linea-de-bit).',
        ],
      },
      {
        titulo: 'Lo que hay entre las dos',
        parrafos: [
          'El mismo cristal, preparado al contrario, con átomos que traen uno de menos. Es lo que las mantiene separadas, porque con la puerta a 0 los electrones de una orilla no tienen cómo llegar a la otra.',
        ],
      },
      {
        titulo: 'De ellas salen los del camino',
        parrafos: [
          'La puerta sola no basta. Tiraría igual, pero sin orillas no habría de dónde traer electrones para el [camino](canal).',
        ],
      },
      {
        titulo: 'Más juntas abrirían antes, y gotearían',
        parrafos: [
          'El transistor sería más pequeño y más rápido, pero estando muy cerca la una de la otra los electrones empiezan a pasar [aunque nadie los llame](caso:cerrado-gotea). En una memoria, donde el vaso tiene que aguantar 64 milésimas de segundo, eso no se puede permitir.{rowhammer §2.4, p. 3}',
        ],
      },
    ],
  },

  vaso: {
    apartados: [
      {
        parrafos: [
          'Uno de los dos vasos llenos de la H, el del 64 por ejemplo, con unas decenas de miles de electrones dentro.{drepper §2.1.2, p. 6} Mientras la [puerta](puerta) está a 0 no tienen por dónde salir, y el nivel se conserva.',
        ],
      },
      {
        titulo: 'Mirarlo le cuesta lo que guardaba',
        parrafos: [
          '[Al abrirlo](caso:abrir) pasa de 1,5 voltios a 0,818, y si estaba [vacío](caso:guardaba-un-cero), de 0 a 0,682. Antes, un vaso lleno y uno vacío se distinguían muy bien. Ahora hay entre ellos 0,136 voltios, once veces menos.',
        ],
      },
      {
        titulo: 'Un pozo más alto que ancho',
        parrafos: [
          'Uno mayor movería más el [cable](linea-de-bit) y se leería mejor, pero en este chip hay dos mil millones y cada uno tiene que ocupar poquísimo. Lo que se hace es darle fondo, hasta que mide muchas veces más de alto que de ancho.',
        ],
      },
      {
        titulo: 'Cerrado también pierde',
        parrafos: [
          'Abierto se queda a medias en unos nanosegundos, y [cerrado](caso:cerrado-gotea) le cuesta decenas de milésimas de segundo. Es millones de veces más, y aun así hay que estar pendiente.',
        ],
      },
    ],
  },

  'linea-de-bit': {
    apartados: [
      {
        parrafos: [
          'El cable que recorre la columna. De él cuelgan los vasos de cientos de filas, y en cada momento solo uno puede estar abierto. Es largo, y en un cable largo cabe carga, como cabe agua en una manguera aunque nadie abra el grifo.{salp §2.3, p. 3}',
        ],
      },
      {
        titulo: 'Once partes que repartir',
        parrafos: [
          'Si en él cabe diez veces lo que en el [vaso](vaso), al juntarlos hay una parte a 1,5 voltios y diez a 0,75, y todas se quedan a (1,5 + 7,5) / 11 = [0,818](caso:abrir). Con el vaso vacío, a 7,5 / 11 = [0,682](caso:guardaba-un-cero).',
          'Los dos casos quedan a la misma distancia de la mitad porque el cable ha salido de la mitad. Es lo que se buscaba al dejarlo a 0,75.',
        ],
      },
      {
        titulo: 'Cuanto más largo, peor',
        parrafos: [
          'Con el doble de filas cabría en él el doble de carga, y del 1 quedaría [un rastro de menos de cuatro centésimas](caso:cable-mas-largo). Le pasaría lo mismo que a una cucharada de azúcar en un vaso o en una jarra. Los bancos se parten en trozos de 512 filas para que ningún cable llegue a ser tan largo.{salp §2.3, p. 3}',
        ],
      },
      {
        titulo: 'Nadie lo ha mirado todavía',
        parrafos: [
          'El cable se ha movido, pero con una diferencia tan pequeña no se puede mandar nada fuera del chip. En su extremo espera el amplificador, que es de lo que trata la lámina siguiente.',
        ],
      },
    ],
  },
};
