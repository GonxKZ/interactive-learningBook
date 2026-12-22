import type { TablaExplicada, Visto } from '#dominio/explicaciones/tabla.ts';

const SDM = 'intel-2026-sdm-vol3a';
const MOTIVO = 'Motivo';
const COMO = 'Cómo se provoca aquí';
const RECIBE = 'Lo que recibe el programa';

const vuelta = (linea: string): Visto => ({ ejemplo: 'llamadas-al-sistema/vueltas', linea });
const fallo = (linea: string): Visto => ({ ejemplo: 'llamadas-al-sistema/excepciones', linea });

const tabla: TablaExplicada = {
  id: 'tab-cinco-excepciones',
  filas: [
    {
      id: 'division',
      rotulo: '0',
      nombre: 'Excepción 0, división imposible',
      causa:
        'El número es el de su sitio en la tabla de puertas. Por la 0 se entra cuando `div` o `idiv`, que dividen enteros, no pueden dar un resultado.',
      despues: [
        'El procesador deja los registros como estaban y apunta la dirección de la división.',
        'Entra en el núcleo por la puerta 0, y Linux manda una señal.',
        'Si el programa la atiende y vuelve sin cambiar nada, la división se repite y vuelve a fallar.',
      ],
      relaciones: [
        {
          con: 'pagina',
          explicacion:
            'Las dos dejan el programa listo para repetir la instrucción. En esta no hay nada que el núcleo pueda arreglar antes.',
        },
      ],
      citas: [{ recurso: SDM, lugar: '«Event 0», pág. 7-25' }],
      celdas: [
        {
          columna: MOTIVO,
          causa:
            'El resultado no se puede escribir en el registro. Entre 0 no hay resultado, y en algún otro caso sale un número que no cabe.',
          sinEllo:
            'El programa seguiría con un número inventado. Es lo que hace RISC-V, que devuelve un −1 y no avisa. Sus autores no quisieron que esta fuera la única operación con números capaz de saltar al núcleo.',
          casos: [
            {
              cuando: 'Divide el entero más pequeño, −2 147 483 648, entre −1',
              pasa: 'El resultado sería uno más que el mayor que cabe en 32 bits. Es la misma excepción, aunque no haya ningún 0.',
              visto: vuelta('INT_MIN / -1: SIGFPE, código 1, vuelta a +0'),
            },
          ],
          citas: [{ recurso: 'riscv-2026-isa-spec', lugar: '§4.5.2 y tabla 22' }],
        },
        {
          columna: COMO,
          causa:
            'El programa calcula el divisor al empezar, para que el compilador no pueda ver que es 0. Si lo escribieras directamente, podría quitar la división.',
          casos: [
            {
              cuando: 'Divide 1 entre 0',
              pasa: 'La dirección de vuelta es la de la propia división.',
              visto: vuelta('1 / 0: SIGFPE, código 1, vuelta a +0'),
            },
            {
              cuando: 'Divide 1,0 entre 0,0, con decimales',
              pasa: 'No hay excepción. El resultado es infinito, que en coma flotante es un valor como otro cualquiera.',
              visto: vuelta('1.0 / 0.0: sigue, y da inf'),
            },
          ],
        },
        {
          columna: RECIBE,
          causa:
            'El procesador dice «0» y nada más. El nombre lo pone el núcleo, que tiene pocas señales y reparte entre ellas muchas excepciones. A las de las cuentas les toca `SIGFPE`, de *floating-point exception*, aunque aquí no haya decimales.',
          casos: [
            {
              cuando: 'Mira los datos que trae la señal',
              pasa: 'El código dice cuál de las cuentas ha fallado, y al lado está la dirección de la división.',
              visto: fallo('--- SIGFPE {si_signo=SIGFPE, si_code=FPE_INTDIV, si_addr=‹A›} ---'),
            },
          ],
          relaciones: [
            { con: `proteccion/${RECIBE}`, explicacion: 'Otro nombre que despista, por el mismo motivo.' },
          ],
          citas: [{ recurso: '03-especificacion-2025-man-man7_signal', lugar: '«Standard signals»' }],
        },
      ],
    },
    {
      id: 'parada',
      rotulo: '3',
      nombre: 'Excepción 3, punto de parada',
      causa:
        'Es la de los depuradores. Cambian el primer byte de una instrucción por este, el `0xCC`, y se guardan el que había.',
      cuando: 'Cuando el programa pasa por ese punto, todas las veces que pase.',
      despues: [
        'El procesador da la instrucción por hecha, apunta la dirección de la siguiente y entra por la puerta 3.',
        'El depurador devuelve el byte original y resta uno a la dirección. Así se ejecuta lo que le habían quitado al programa.',
        'Para que el punto siga puesto, deja correr esa sola instrucción y vuelve a escribir el `0xCC`.',
      ],
      relaciones: [
        {
          con: 'no-existe',
          explicacion:
            'Las dos se pueden escribir a propósito. `int3` es para parar y seguir, y `ud2` para que no se siga.',
        },
      ],
      celdas: [
        {
          columna: MOTIVO,
          causa: 'Alguien quería que el programa se parase justo ahí. No ha fallado nada.',
          sinEllo:
            'Habría que ejecutar el programa instrucción a instrucción, mirando cada vez si ya ha llegado. El procesador tiene también unos registros para vigilar direcciones, pero son pocos.',
          citas: [{ recurso: SDM, lugar: '«Event 3», pág. 7-29' }],
        },
        {
          columna: COMO,
          causa:
            '`int3` ocupa un solo byte para que quepa encima de cualquier otra instrucción sin tocar la que va detrás.',
          casos: [
            {
              cuando: 'Se mira a dónde iba a volver',
              pasa: 'Un byte más allá de `int3`. Es la única de las cinco que no apunta a su propia instrucción.',
              visto: vuelta('int3: SIGTRAP, código 128, vuelta a +1'),
            },
          ],
          relaciones: [
            {
              con: 'division',
              explicacion: 'Aquella se anuncia antes de hacer la instrucción y esta, después.',
            },
          ],
        },
        {
          columna: RECIBE,
          causa:
            'Linux prepara la señal 5, `SIGTRAP`. Si hay un depurador, para el programa y le avisa a él antes de entregarla.',
          casos: [
            {
              cuando: 'Nadie está depurando',
              pasa: 'La señal le llega al programa, que muere si no la espera.',
              visto: fallo('+++ killed by SIGTRAP (core dumped) +++'),
            },
          ],
        },
      ],
    },
    {
      id: 'no-existe',
      rotulo: '6',
      nombre: 'Excepción 6, instrucción que no existe',
      causa: 'Los bytes que tocaba ejecutar no son ninguna instrucción que este procesador pueda hacer ahí.',
      cuando:
        'Cuando el programa salta a donde no hay código, y también cuando se compiló para un procesador más nuevo que el tuyo.',
      relaciones: [
        {
          con: 'proteccion',
          explicacion: 'La 13 suele decir «sé lo que es y tú no puedes». Esta dice «no sé qué es esto».',
        },
        { con: 'parada', explicacion: 'La otra que se escribe adrede en el código.' },
      ],
      citas: [{ recurso: SDM, lugar: '«Event 6», pág. 7-32' }],
      celdas: [
        {
          columna: MOTIVO,
          causa: 'El procesador no ejecuta nada. Apunta la dirección de esos bytes y entra por la puerta 6.',
          sinEllo:
            'Cada modelo haría una cosa distinta con unos bytes que nadie ha definido. Y al añadir instrucciones nuevas, los modelos viejos las confundirían con otra cosa.',
          casos: [
            {
              cuando: 'La instrucción existe y está reservada al nivel 0',
              pasa: 'Suele ser otra excepción, la 13. Alguna, como `monitor`, da la 6 aunque el procesador la conozca.',
              visto: vuelta('monitor: SIGILL, código 2, vuelta a +0'),
            },
            {
              cuando: 'El procesador se la encuentra al adelantarse por un camino que luego no se toma',
              pasa: 'No hay excepción. Solo cuenta cuando le llega el turno de verdad.',
              visto: null,
            },
          ],
          relaciones: [{ con: `proteccion/${COMO}`, explicacion: 'La reservada corriente, que da la 13.' }],
          citas: [{ recurso: SDM, lugar: '«Event 6», pág. 7-32' }],
        },
        {
          columna: COMO,
          causa:
            '`ud2` son dos bytes reservados para que esto ocurra siempre. Ningún modelo futuro los usará para otra cosa.',
          casos: [
            {
              cuando: 'Se mira a dónde iba a volver',
              pasa: 'A la propia `ud2`, así que repetir no sirve de nada.',
              visto: vuelta('ud2: SIGILL, código 2, vuelta a +0'),
            },
          ],
        },
        {
          columna: RECIBE,
          causa: 'La señal 4, `SIGILL`, de *illegal instruction*, con la dirección de esos bytes.',
          casos: [
            {
              cuando: 'Mira los datos que trae la señal',
              pasa: 'El código dice que la operación no es válida.',
              visto: fallo('--- SIGILL {si_signo=SIGILL, si_code=ILL_ILLOPN, si_addr=‹A›} ---'),
            },
          ],
        },
      ],
    },
    {
      id: 'proteccion',
      rotulo: '13',
      nombre: 'Excepción 13, protección general',
      causa:
        'Es el cajón de las reglas rotas que no tienen un número propio. El manual llena con sus casos más de una página.',
      despues: [
        'El procesador deja la instrucción sin hacer y entra por la puerta 13.',
        'El núcleo mira si es uno de los pocos casos que contesta él.',
        'Si no lo es, manda la señal, y el programa muere si no la atiende.',
      ],
      relaciones: [
        { con: 'pagina', explicacion: 'Reciben la misma señal. Se distinguen por la dirección que trae.' },
        {
          con: 'no-existe',
          explicacion: 'Allí el procesador no reconoce la instrucción. Aquí falta permiso.',
        },
      ],
      citas: [{ recurso: SDM, lugar: '«Event 13», págs. 7-44 y 7-45' }],
      celdas: [
        {
          columna: MOTIVO,
          causa: 'El programa ha roto una regla que no tiene que ver con las páginas de la memoria.',
          sinEllo:
            'Cualquier programa podría dormir el procesador o cambiar la tabla de puertas, y no quedaría ningún núcleo que proteger.',
          casos: [
            {
              cuando: 'Lee la dirección `0x8000000000000000`, que en x86-64 no es válida',
              pasa: 'También es la 13. Está tan mal escrita que el procesador ni la busca en el mapa.',
              visto: vuelta('leer 0x8000000000000000: SIGSEGV, código 128, vuelta a +0'),
            },
            {
              cuando: 'Lee la misma con `rbp`, el registro de la pila, de base',
              pasa: 'Es la 12, fallo de pila, y la señal pasa a ser `SIGBUS`.',
              visto: vuelta('leer 0x8000000000000000 con rbp: SIGBUS, código 128, vuelta a +0'),
            },
          ],
          relaciones: [{ con: `pagina/${MOTIVO}`, explicacion: 'Lo que sí tiene que ver con las páginas.' }],
          citas: [{ recurso: SDM, lugar: '«Event 12», pág. 7-43, y «Event 13», pág. 7-44' }],
        },
        {
          columna: COMO,
          causa:
            '`hlt` para el procesador hasta la siguiente interrupción, y eso solo puede hacerlo el nivel 0.',
          casos: [
            {
              cuando: 'Ejecuta `hlt` en el nivel 3',
              pasa: 'La vuelta apunta a ella misma, que no se ha hecho.',
              visto: vuelta('hlt: SIGSEGV, código 128, vuelta a +0'),
            },
            {
              cuando: 'Ejecuta `sidt` en un procesador que la reserva',
              pasa: 'Es la 13 y el programa no muere. Linux la reconoce, se inventa la respuesta y le deja seguir.',
              visto: {
                ejemplo: 'nucleo-y-privilegios/intentos',
                linea: 'sidt                         sigue, y la tabla está en 0xffffffffffff0000',
              },
            },
          ],
        },
        {
          columna: RECIBE,
          causa:
            'El procesador no cuenta qué dirección ha tenido la culpa, porque en casi todos los casos no hay ninguna. El núcleo tampoco se la inventa.',
          casos: [
            {
              cuando: '`strace` enseña la señal',
              pasa: 'El motivo es `SI_KERNEL`, y donde iría la dirección hay un `NULL`.',
              visto: fallo('--- SIGSEGV {si_signo=SIGSEGV, si_code=SI_KERNEL, si_addr=NULL} ---'),
            },
          ],
          relaciones: [
            {
              con: `pagina/${RECIBE}`,
              explicacion:
                'La misma señal. Allí `NULL` puede ser la dirección de verdad, y hay que mirar el motivo.',
            },
          ],
          citas: [{ recurso: SDM, lugar: '«Event 13», pág. 7-45' }],
        },
      ],
    },
    {
      id: 'pagina',
      rotulo: '14',
      nombre: 'Excepción 14, fallo de página',
      causa:
        'Es la más corriente de las cinco, y casi nunca es un error. El núcleo la usa para dar la memoria cuando se toca y no cuando se pide.',
      cuando: 'Al leer, al escribir y al ir a buscar la siguiente instrucción.',
      despues: [
        'El procesador deja la dirección en el registro `cr2` y entra por la puerta 14.',
        'El núcleo la busca en la lista de lo que le ha dado al programa. Si solo faltaba la página, la pone y la instrucción se repite.',
        'Si no tiene arreglo, manda una señal.',
      ],
      relaciones: [
        {
          con: 'proteccion',
          explicacion:
            'Una dirección bien escrita que no está en el mapa es la 14. Una mal escrita no llega al mapa, y casi siempre es la 13.',
        },
        {
          con: 'division',
          explicacion: 'Repetir solo sirve si antes se ha arreglado el motivo, y aquí se puede.',
        },
      ],
      citas: [{ recurso: SDM, lugar: '«Event 14» y fig. 7-11, págs. 7-47 a 7-50' }],
      celdas: [
        {
          columna: MOTIVO,
          causa:
            'El procesador ha buscado una dirección en el mapa del programa y no ha podido usarla. O la página no está puesta, o está y no se permite lo que quería hacer.',
          sinEllo:
            'El núcleo tendría que dar toda la memoria al prometerla. No podría copiar una página solo cuando alguien escribe en ella, ni guardar en el disco las que llevan tiempo sin tocarse.',
          casos: [
            {
              cuando: 'Escribe encima de su propio código',
              pasa: 'La página está, pero es solo para leer. El código 2 es el de los permisos.',
              visto: vuelta(
                'escribir en el propio código: SIGSEGV, código 2, vuelta a +0, dirección que existe',
              ),
            },
          ],
          citas: [{ recurso: SDM, lugar: '«Event 14» y fig. 7-11, págs. 7-47 a 7-50' }],
        },
        {
          columna: COMO,
          causa: 'En la dirección 0 un programa no tiene nada, así que usar un puntero nulo falla enseguida.',
          casos: [
            {
              cuando: 'Lee la dirección 0',
              pasa: 'El código 1 quiere decir que la dirección no está en el mapa.',
              visto: vuelta('leer la dirección 0: SIGSEGV, código 1, vuelta a +0, dirección 0'),
            },
            {
              cuando: 'Le da una dirección así al núcleo, dentro de una petición',
              pasa: 'No hay señal. El núcleo contesta con un error y el programa sigue vivo.',
              visto: { ejemplo: 'llamadas-al-sistema/puntero-malo', linea: 'segunda: write ha devuelto -1' },
            },
          ],
        },
        {
          columna: RECIBE,
          causa:
            'Si el núcleo lo arregla, nada. Si no, casi siempre `SIGSEGV`, con la dirección que quedó en `cr2`. Es la pista con la que un depurador dice qué puntero estaba mal.',
          casos: [
            {
              cuando: 'Toca 245 páginas de un bloque recién pedido',
              pasa: 'Se resuelven 244 excepciones y no le llega ni una señal. La primera página ya la había tocado `malloc`.',
              visto: { ejemplo: 'llamadas-al-sistema/sin-culpa', linea: '244 excepciones y ningún error' },
            },
            {
              cuando: 'Lee un archivo puesto en la memoria más allá de su final',
              pasa: 'La página es suya, pero no hay nada con que llenarla. La señal es `SIGBUS`.',
              visto: vuelta(
                'leer más allá del final de un archivo: SIGBUS, código 2, vuelta a +0, dirección que existe',
              ),
            },
          ],
          relaciones: [
            { con: `proteccion/${RECIBE}`, explicacion: 'La misma señal sin ninguna dirección útil.' },
          ],
          citas: [{ recurso: SDM, lugar: '«Event 14», pág. 7-49' }],
        },
      ],
    },
  ],
};

export default tabla;
