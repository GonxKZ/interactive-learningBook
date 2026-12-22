import type { TablaExplicada, Visto } from '#dominio/explicaciones/tabla.ts';

const SDM = 'intel-2026-sdm-vol3a';
const XV6 = '03-libro-2025-xv6-riscv-rev5';

const vuelta = (linea: string): Visto => ({ ejemplo: 'llamadas-al-sistema/vueltas', linea });

const tabla: TablaExplicada = {
  id: 'tab-tres-maneras-de-entrar',
  filas: [
    {
      id: 'llamada',
      rotulo: '**Llamada al sistema**',
      causa:
        'El programa necesita algo que su nivel no le deja hacer. Pone el número de la petición y los datos en unos registros y ejecuta la instrucción que existe para eso. De los tres saltos es el único que alguien ha escrito queriendo entrar.',
      cuando:
        'Al ejecutar `syscall` en x86-64 o `ecall` en RISC-V. Con los mismos datos vuelve a ocurrir en el mismo punto.',
      despues: [
        'El procesador apunta a dónde hay que volver, sube de nivel y salta a la dirección que el núcleo dejó escrita al arrancar.',
        'El núcleo guarda los registros del programa, busca la petición por su número y comprueba los datos antes de fiarse de ellos.',
        'Deja la respuesta en un registro, `rax` en x86-64, y el programa sigue detrás de la instrucción.',
      ],
      sinEllo:
        'El programa podría calcular y poco más. Ni siquiera tendría manera de decir que ha terminado, porque terminar también es una petición.',
      casos: [
        {
          cuando: 'La petición es corta, como `getpid`',
          pasa: 'El programa sigue dos bytes más allá, que es lo que ocupa `syscall`.',
          visto: vuelta('syscall: sigue, vuelta a +2'),
        },
        {
          cuando: 'Los datos están mal, por ejemplo un archivo que no está abierto',
          pasa: 'Vuelve igual, con un número negativo que dice por qué no. El programa no muere.',
          visto: { ejemplo: 'llamadas-al-sistema/errores', linea: 'mi_write devuelve -9' },
        },
        {
          cuando: 'La petición es `exit`',
          pasa: 'No vuelve nunca. Es una de las pocas que no tienen respuesta, y `strace` escribe un signo de interrogación donde iría.',
          visto: {
            ejemplo: 'llamadas-al-sistema/sin-biblioteca',
            linea: 'exit(0)                                 = ?',
          },
        },
        {
          cuando: 'Pide leer del teclado y nadie ha escrito nada',
          pasa: 'El núcleo aparta el programa y pone otro. La vuelta llega cuando haya una tecla, y puede tardar horas.',
          visto: null,
        },
      ],
      relaciones: [
        {
          con: 'excepcion',
          explicacion:
            'Las dos las causa la instrucción que se está ejecutando. Una es una petición y la otra, un tropiezo.',
        },
        {
          con: 'interrupcion',
          explicacion:
            'Muchas peticiones las acaba una interrupción. `write` vuelve con los bytes a medio mandar, y del resto se encargan los avisos del aparato.',
        },
        {
          con: 'llamada/Después',
          explicacion: 'Por qué sigue detrás de la instrucción y no la repite.',
        },
      ],
      citas: [
        { recurso: XV6, lugar: '§4.1, pág. 44, y §6.2, pág. 58' },
        { recurso: SDM, lugar: '§6.8.8, pág. 6-22' },
      ],
      celdas: [
        {
          columna: 'Después',
          causa:
            'La petición ya está hecha cuando el programa recupera el procesador. Si volviera a `syscall`, la pediría otra vez, y así para siempre.',
          cuando:
            'En la vuelta, que es cuando se carga el contador de programa. En x86-64 la dirección la ha dejado el propio procesador en `rcx`, y ya es la de detrás.',
          casos: [
            {
              cuando: 'En x86-64',
              pasa: 'La dirección de vuelta está dos bytes después de `syscall`, sin que el núcleo haga nada.',
              visto: vuelta('syscall: sigue, vuelta a +2'),
            },
            {
              cuando: 'En RISC-V',
              pasa: 'El procesador apunta la dirección de la propia `ecall`. Es xv6 quien le suma cuatro, que es lo que ocupa. Si se le olvidara, el programa repetiría la petición sin fin.',
              visto: null,
            },
          ],
          relaciones: [
            {
              con: 'excepcion/Después',
              explicacion:
                'Allí hace falta lo contrario. La instrucción no ha llegado a hacerse y hay que darle otra oportunidad.',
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
        'El procesador intenta una instrucción y no puede acabarla. El divisor es 0, la página no está puesta o el nivel no alcanza. Apunta el motivo con un número y le pasa el problema al núcleo.',
      cuando:
        'Al ejecutar esa instrucción. Con los mismos datos vuelve a ocurrir en el mismo punto, y con otros puede no ocurrir nunca.',
      despues: [
        'El procesador deja los registros como si la instrucción no hubiera empezado y entra en el núcleo por la puerta de ese número.',
        'El núcleo mira si tiene arreglo. Si faltaba una página que él mismo había prometido, la pone.',
        'Arreglado el motivo, la instrucción se repite. Si no lo tenía, el programa recibe una señal, y muere si no ha dicho qué hacer con ella.',
      ],
      sinEllo:
        'El procesador solo podría inventarse un resultado y seguir. El núcleo, además, tendría que dar toda la memoria en el momento de prometerla, porque no se enteraría de cuándo se toca.',
      casos: [
        {
          cuando: 'Escribe por primera vez en una página recién pedida',
          pasa: 'Hay una excepción, el núcleo pone la página y el programa sigue sin saberlo.',
          visto: vuelta('escribir en una página nueva: sigue, excepciones: 1'),
        },
        {
          cuando: 'Vuelve a escribir en la misma',
          pasa: 'Ya está puesta. La misma instrucción se ejecuta entera sin que el núcleo intervenga.',
          visto: vuelta('volver a escribir en ella: sigue, excepciones: 0'),
        },
        {
          cuando: 'Divide entre 0',
          pasa: 'No hay nada que arreglar. Recibe `SIGFPE`.',
          visto: vuelta('1 / 0: SIGFPE, código 1, vuelta a +0'),
        },
        {
          cuando: 'El fallo es del propio núcleo',
          pasa: 'No hay nadie por encima que lo arregle. xv6 escribe un mensaje y se para.',
          visto: null,
        },
      ],
      relaciones: [
        {
          con: 'llamada',
          explicacion: 'Se parecen en todo menos en la intención, y por eso pueden usar la misma puerta.',
        },
        {
          con: 'interrupcion',
          explicacion:
            'También entra sin que el programa lo pida, pero en una excepción se puede señalar a la instrucción culpable.',
        },
      ],
      citas: [
        { recurso: SDM, lugar: '§7.5 y §7.6, págs. 7-4 y 7-5' },
        { recurso: XV6, lugar: '§4.5, pág. 48' },
      ],
      celdas: [
        {
          columna: 'Después',
          causa:
            'La dirección a la que se vuelve la apunta el procesador al entrar. En las excepciones que se anuncian antes de hacer la instrucción es la de esa misma instrucción, y por eso se repite.',
          cuando:
            'Cada vez que el núcleo devuelve el procesador al programa sin cambiar esa dirección. Si la cambia, el programa sigue donde diga el núcleo.',
          casos: [
            {
              cuando: 'Lee de una dirección que no es suya',
              pasa: 'La vuelta apunta a la misma lectura. Si el programa atiende la señal y vuelve sin tocar nada, falla otra vez.',
              visto: vuelta('leer la dirección 0: SIGSEGV, código 1, vuelta a +0, dirección 0'),
            },
            {
              cuando: 'Ejecuta `int3`',
              pasa: 'La vuelta apunta un byte más allá. Esta excepción se anuncia cuando la instrucción ya está hecha, y el depurador tiene que restar uno para saber dónde la puso.',
              visto: vuelta('int3: SIGTRAP, código 128, vuelta a +1'),
            },
            {
              cuando: 'Es un error grave de la máquina',
              pasa: 'Puede que la dirección apuntada no sirva. Intel llama a esas excepciones *abort*, y el programa no se puede reanudar.',
              visto: null,
            },
          ],
          relaciones: [
            {
              con: 'llamada/Después',
              explicacion: 'Una petición ya está atendida y no debe repetirse.',
            },
            {
              con: 'interrupcion/Después',
              explicacion: 'Allí la instrucción a la que se vuelve no ha tenido nada que ver.',
            },
          ],
          citas: [{ recurso: SDM, lugar: '§7.5, pág. 7-5, y «Event 3», pág. 7-29' }],
        },
      ],
    },
    {
      id: 'interrupcion',
      rotulo: '**Interrupción**',
      causa:
        'Un aparato quiere que le hagan caso. Ha llegado un paquete, el disco ha terminado o ha vencido el plazo del reloj. El programa que estaba en el procesador no tiene ninguna relación con ello.',
      cuando:
        'Entre dos instrucciones, si las interrupciones están encendidas. Repite el programa y llegará en otro sitio, o no llegará.',
      despues: [
        'El aparato avisa a un repartidor, que elige un procesador. Ese procesador apunta por dónde iba y entra en el núcleo.',
        'El núcleo averigua qué aparato ha sido, recoge lo que se perdería si tardara y deja el trabajo largo para después.',
        'El programa sigue en la instrucción que le tocaba. Ha perdido un poco de tiempo.',
      ],
      sinEllo:
        'El núcleo tendría que ir preguntando a cada aparato. Y un programa con un bucle infinito se quedaría el procesador, porque no habría reloj que se lo quitara.',
      casos: [
        {
          cuando: 'Se cuentan durante un segundo en un ordenador en marcha',
          pasa: 'Las del reloj ganan por mucho a las del disco.',
          visto: { ejemplo: 'llamadas-al-sistema/interrupciones', linea: '17437  timer interrupts' },
        },
        {
          cuando: 'Quien avisa es otro procesador',
          pasa: 'También es una interrupción. Linux las usa, entre otras cosas, para pedirle a un procesador que mire si le toca cambiar de programa.',
          visto: { ejemplo: 'llamadas-al-sistema/interrupciones', linea: '1211  Rescheduling interrupts' },
        },
        {
          cuando: 'Llega mientras trabaja el núcleo, con las interrupciones encendidas',
          pasa: 'Se entra en el núcleo desde el núcleo. xv6 guarda los registros en la pila que estaba usando y al acabar sigue por donde iba.',
          visto: null,
        },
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
            'En RISC-V entran por la misma puerta. El núcleo las distingue por el bit más alto de `scause`.',
        },
        {
          con: 'llamada',
          explicacion:
            'Suele ser la que despierta al programa que se quedó esperando dentro de una petición.',
        },
        {
          con: 'interrupcion/Cuándo llega',
          explicacion: 'Qué quiere decir «entre dos instrucciones», y qué pasa si están apagadas.',
        },
      ],
      citas: [
        {
          recurso: '03-guia_curso-2024-mit-61810-l-interrupt',
          lugar: '«how does kernel see interrupts?» y «kernelvec.S»',
        },
        { recurso: XV6, lugar: '§4.5, pág. 48' },
        { recurso: '03-libro-2023-ostep-36-file-devices', lugar: '§36.4, pág. 6' },
      ],
      celdas: [
        {
          columna: 'Cuándo llega',
          causa:
            'El aparato avisa cuando le parece, pero el procesador solo atiende el aviso al acabar una instrucción y antes de empezar la siguiente. Así el programa se puede reanudar sin que se note.',
          cuando:
            'En la primera frontera entre instrucciones en la que las interrupciones estén encendidas. A un programa corriente se las encuentra siempre encendidas, porque él no puede apagarlas.',
          casos: [
            {
              cuando: 'El núcleo las ha apagado',
              pasa: 'El aviso no se pierde. Se queda esperando y entra en cuanto las encienda.',
              visto: null,
            },
            {
              cuando: 'La instrucción copia ella sola muchos bytes, como `rep movsb`',
              pasa: 'Entra entre un byte y el siguiente. Los registros quedan listos para continuar la copia, y al volver sigue por donde iba.',
              visto: null,
            },
          ],
          relaciones: [
            {
              con: 'excepcion',
              explicacion:
                'También se anuncia en una frontera, pero la elige la instrucción que falla y no un aparato.',
            },
          ],
          citas: [
            { recurso: SDM, lugar: '§7.6, pág. 7-5' },
            { recurso: XV6, lugar: '§4.1, pág. 44' },
          ],
        },
        {
          columna: 'Después',
          causa:
            'El procesador apuntó la dirección de la instrucción que iba a empezar, y el núcleo devuelve los registros como estaban. Para el programa no ha pasado nada.',
          cuando: 'Cuando el núcleo decide devolverle el procesador, que puede no ser enseguida.',
          casos: [
            {
              cuando: 'El aviso era del reloj y se había acabado su turno',
              pasa: 'El núcleo pone otro programa. El primero seguirá en la misma instrucción cuando le vuelva a tocar.',
              visto: null,
            },
            {
              cuando: 'El programa se dedica a mirar el contador del procesador',
              pasa: 'Es la manera que tiene de sospecharlo. Aquí ve más de mil huecos en los que el contador ha avanzado sin él.',
              visto: {
                ejemplo: 'nucleo-y-privilegios/huecos',
                linea: '1170 huecos que suman 27790 us; el mayor, 3020 us',
              },
            },
          ],
          relaciones: [
            {
              con: 'excepcion/Después',
              explicacion: 'También se vuelve a una instrucción sin hacer, pero allí es la que ha fallado.',
            },
          ],
          citas: [{ recurso: XV6, lugar: '§4.2, pág. 46, y §4.5, pág. 49' }],
        },
      ],
    },
  ],
};

export default tabla;
