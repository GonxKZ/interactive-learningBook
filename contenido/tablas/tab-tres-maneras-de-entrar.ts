import type { TablaExplicada, Visto } from '#dominio/explicaciones/tabla.ts';

const SDM = 'intel-2026-sdm-vol3a';
const XV6 = '03-libro-2025-xv6-riscv-rev5';
const PROVOCA = 'Quién la provoca';
const LLEGA = 'Cuándo llega';
const DESPUES = 'Después';

const vuelta = (linea: string): Visto => ({ ejemplo: 'llamadas-al-sistema/vueltas', linea });

const tabla: TablaExplicada = {
  id: 'tab-tres-maneras-de-entrar',
  filas: [
    {
      id: 'llamada',
      rotulo: '**Llamada al sistema**',
      causa:
        'El programa necesita algo que su nivel no le deja hacer. Pone el número de la petición y los datos en unos registros y ejecuta la instrucción que existe para eso.',
      sinEllo:
        'El programa podría calcular y poco más. Ni siquiera tendría manera de decir que ha terminado, porque terminar también es una petición.',
      relaciones: [
        {
          con: 'interrupcion',
          explicacion:
            'Muchas peticiones las acaba una interrupción. `write` vuelve con los bytes a medio mandar, y del resto se encargan los avisos del aparato.',
        },
      ],
      citas: [{ recurso: XV6, lugar: '§4.1, pág. 44, y §6.2, pág. 58' }],
      celdas: [
        {
          columna: PROVOCA,
          causa:
            'Una instrucción que alguien ha escrito queriendo entrar. Casi es la única. Con `int3` también se entra a propósito, y cuenta como excepción.',
          casos: [
            {
              cuando: 'Los datos están mal, por ejemplo un archivo que no está abierto',
              pasa: 'Sigue siendo una petición. Vuelve con un número negativo que dice por qué no, y el programa no muere.',
              visto: { ejemplo: 'llamadas-al-sistema/errores', linea: 'mi_write devuelve -9' },
            },
          ],
          relaciones: [
            {
              con: `excepcion/${PROVOCA}`,
              explicacion: 'También la causa una instrucción, que casi nunca lo pretendía.',
            },
          ],
        },
        {
          columna: LLEGA,
          causa:
            'El procesador apunta a dónde hay que volver, sube de nivel y salta a la dirección que el núcleo dejó escrita al arrancar.',
          cuando: 'Con los mismos datos vuelve a ocurrir en el mismo punto.',
          casos: [
            {
              cuando: 'Pide leer del teclado y nadie ha escrito nada',
              pasa: 'Entra enseguida, y tarda en volver. El núcleo aparta el programa y pone otro hasta que haya una tecla.',
              visto: null,
            },
          ],
          relaciones: [
            {
              con: `interrupcion/${LLEGA}`,
              explicacion: 'La que despertará al programa cuando pulsen la tecla.',
            },
          ],
          citas: [
            { recurso: SDM, lugar: '§6.8.8, pág. 6-22' },
            { recurso: XV6, lugar: '§4.1, pág. 44' },
          ],
        },
        {
          columna: DESPUES,
          causa:
            'La petición suele estar ya hecha. Si el programa volviera a la misma instrucción, la pediría otra vez.',
          casos: [
            {
              cuando: 'En x86-64',
              pasa: 'El procesador deja en `rcx` la dirección de detrás, dos bytes más allá de `syscall`.',
              visto: vuelta('syscall: sigue, vuelta a +2'),
            },
            {
              cuando: 'En RISC-V',
              pasa: 'El procesador apunta la propia `ecall`, y es xv6 quien le suma cuatro, que es lo que ocupa.',
              visto: null,
            },
            {
              cuando: 'Una señal la interrumpe mientras espera, y el programa ha pedido `SA_RESTART`',
              pasa: 'No estaba atendida. El núcleo apunta la vuelta a la propia `syscall` y la petición se repite.',
              visto: vuelta('read interrumpido, con SA_RESTART: SIGALRM, código 128, vuelta a +0'),
            },
            {
              cuando: 'Es `exit`',
              pasa: 'No vuelve nunca, y `strace` escribe un signo de interrogación donde iría la respuesta.',
              visto: {
                ejemplo: 'llamadas-al-sistema/sin-biblioteca',
                linea: 'exit(0)                                 = ?',
              },
            },
          ],
          relaciones: [
            {
              con: `excepcion/${DESPUES}`,
              explicacion: 'Allí lo normal es repetir, porque la instrucción no ha llegado a hacerse.',
            },
          ],
          citas: [
            { recurso: SDM, lugar: '§6.8.8, pág. 6-22' },
            { recurso: XV6, lugar: '§4.2, pág. 46' },
          ],
        },
      ],
    },
    {
      id: 'excepcion',
      rotulo: '**Excepción**',
      causa:
        'El procesador se encuentra con algo que no puede resolver él. Lo apunta con un número y le pasa el problema al núcleo.',
      sinEllo:
        'El procesador solo podría inventarse un resultado y seguir. El núcleo, además, tendría que dar toda la memoria al prometerla, porque no se enteraría de cuándo se toca.',
      relaciones: [
        {
          con: 'llamada',
          explicacion:
            'Las dos las causa la instrucción que se está ejecutando. En RISC-V entran por la misma puerta, y en x86-64 `syscall` tiene la suya.',
        },
      ],
      citas: [{ recurso: SDM, lugar: '§7.5 y §7.6, págs. 7-4 y 7-5' }],
      celdas: [
        {
          columna: PROVOCA,
          causa:
            'Casi siempre, una instrucción que se ha quedado a medias. El divisor es 0, la página no está puesta o el nivel no alcanza.',
          casos: [
            {
              cuando: 'Es `int3`',
              pasa: 'Esta sí se acaba, y la han escrito para parar ahí. Por eso la vuelta ya apunta a la siguiente.',
              visto: vuelta('int3: SIGTRAP, código 128, vuelta a +1'),
            },
            {
              cuando: 'La instrucción es del propio núcleo',
              pasa: 'xv6 no sabe arreglarlo, así que escribe un mensaje y se para.',
              visto: null,
            },
          ],
          relaciones: [
            {
              con: `interrupcion/${PROVOCA}`,
              explicacion: 'Allí no se puede señalar a ninguna instrucción culpable.',
            },
          ],
          citas: [{ recurso: XV6, lugar: '§4.5, pág. 48' }],
        },
        {
          columna: LLEGA,
          causa:
            'El procesador deja los registros casi siempre como si la instrucción no hubiera empezado, y entra por la puerta del número que toca.',
          cuando:
            'Con los mismos datos vuelve a ocurrir en el mismo punto, y con otros puede no ocurrir nunca.',
          casos: [
            {
              cuando: 'Escribe por primera vez en una página recién pedida',
              pasa: 'Hay una excepción, el núcleo pone la página y el programa sigue sin saberlo.',
              visto: vuelta('escribir en una página nueva: sigue, excepciones: 1'),
            },
            {
              cuando: 'Vuelve a escribir en la misma',
              pasa: 'Ya está puesta, y la misma instrucción se ejecuta sin que el núcleo intervenga.',
              visto: vuelta('volver a escribir en ella: sigue, excepciones: 0'),
            },
          ],
        },
        {
          columna: DESPUES,
          causa:
            'La dirección de vuelta la apunta el procesador al entrar. Casi siempre es la de la propia instrucción, y por eso se repite cuando el núcleo ha arreglado el motivo.',
          casos: [
            {
              cuando: 'No tiene arreglo, como leer de una dirección que no es suya',
              pasa: 'El programa recibe una señal. Si la atiende y vuelve sin tocar nada, falla otra vez.',
              visto: vuelta('leer la dirección 0: SIGSEGV, código 1, vuelta a +0, dirección 0'),
            },
            {
              cuando: 'Es un error grave de la máquina',
              pasa: 'Puede que la dirección apuntada no sirva. Intel llama a esas excepciones *abort*, y el programa no se puede reanudar.',
              visto: null,
            },
          ],
          relaciones: [
            { con: `llamada/${DESPUES}`, explicacion: 'Una petición atendida no debe repetirse.' },
          ],
          citas: [{ recurso: SDM, lugar: '§7.5, pág. 7-5' }],
        },
      ],
    },
    {
      id: 'interrupcion',
      rotulo: '**Interrupción**',
      causa:
        'Un aparato quiere que le hagan caso. El programa que estaba en el procesador no tiene ninguna relación con ello.',
      sinEllo:
        'El núcleo tendría que ir preguntando a cada aparato. Y un programa con un bucle infinito se quedaría el procesador, porque no habría reloj que se lo quitara.',
      casos: [
        {
          cuando: 'Llegan más deprisa de lo que se atienden',
          pasa: 'El procesador no hace otra cosa que atenderlas, y ningún programa avanza. Se llama *livelock*.',
          visto: null,
        },
      ],
      relaciones: [
        {
          con: 'excepcion',
          explicacion:
            'En xv6 entran por la misma puerta, y el núcleo las distingue por el bit más alto de `scause`.',
        },
      ],
      citas: [{ recurso: '03-libro-2023-ostep-36-file-devices', lugar: '§36.4, pág. 6' }],
      celdas: [
        {
          columna: PROVOCA,
          causa:
            'Ha llegado un paquete, el disco ha terminado o ha vencido el plazo del reloj. El aparato avisa a un repartidor, que elige un procesador.',
          casos: [
            {
              cuando: 'Se cuentan durante un segundo en un ordenador en marcha',
              pasa: 'Las del reloj ganan por mucho a las del disco.',
              visto: { ejemplo: 'llamadas-al-sistema/interrupciones', linea: '17437  timer interrupts' },
            },
            {
              cuando: 'Quien avisa es otro procesador',
              pasa: 'También es una interrupción. Linux la usa, entre otras cosas, para pedirle que mire si le toca cambiar de programa.',
              visto: {
                ejemplo: 'llamadas-al-sistema/interrupciones',
                linea: '1211  Rescheduling interrupts',
              },
            },
          ],
          relaciones: [{ con: `excepcion/${PROVOCA}`, explicacion: 'Allí sí hay una instrucción culpable.' }],
          citas: [
            {
              recurso: '03-guia_curso-2024-mit-61810-l-interrupt',
              lugar: '«how does kernel see interrupts?»',
            },
          ],
        },
        {
          columna: LLEGA,
          causa:
            'El aparato avisa cuando le parece, y el procesador lo atiende al acabar una instrucción y antes de empezar la siguiente. Así el programa se puede reanudar sin que se note.',
          casos: [
            {
              cuando: 'El núcleo las ha apagado',
              pasa: 'El aviso espera y entra en cuanto las encienda. Dos iguales se juntan en uno, y por eso el núcleo mira cuánto trabajo hay.',
              visto: null,
            },
            {
              cuando: 'Es de las que no se pueden apagar, una *NMI*',
              pasa: 'Entra aunque las demás estén apagadas.',
              visto: null,
            },
            {
              cuando: 'La instrucción copia ella sola muchos bytes, como `rep movsb`',
              pasa: 'Entra entre un byte y el siguiente, y al volver la copia sigue por donde iba.',
              visto: null,
            },
          ],
          relaciones: [
            {
              con: `excepcion/${LLEGA}`,
              explicacion: 'También llega en una frontera, pero la elige la instrucción que falla.',
            },
          ],
          citas: [
            { recurso: SDM, lugar: '§7.6, pág. 7-5, §7.7, pág. 7-6, y §13.8.4, pág. 13-31' },
            { recurso: XV6, lugar: '§4.1, pág. 44' },
          ],
        },
        {
          columna: DESPUES,
          causa:
            'El procesador apuntó la dirección de la instrucción que iba a empezar, y el núcleo devuelve los registros como estaban. Para el programa no ha pasado nada.',
          casos: [
            {
              cuando: 'El aviso era del reloj y se había acabado su turno',
              pasa: 'El núcleo pone otro programa. El primero seguirá en la misma instrucción cuando le vuelva a tocar.',
              visto: null,
            },
            {
              cuando: 'El programa se dedica a mirar el contador del procesador',
              pasa: 'Puede sospecharlo. Aquí ve más de mil huecos en los que el contador ha avanzado sin él.',
              visto: {
                ejemplo: 'nucleo-y-privilegios/huecos',
                linea: '1170 huecos que suman 27790 us; el mayor, 3020 us',
              },
            },
          ],
          relaciones: [
            {
              con: `excepcion/${DESPUES}`,
              explicacion:
                'También se vuelve a una instrucción sin hacer. Allí es la que ha fallado, y aquí la siguiente.',
            },
          ],
          citas: [{ recurso: XV6, lugar: '§4.2, pág. 46, y §4.5, pág. 49' }],
        },
      ],
    },
  ],
};

export default tabla;
