import type { TablaExplicada, Visto } from '#dominio/explicaciones/tabla.ts';

const SDM = 'intel-2026-sdm-vol3a';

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
        'El resultado no se puede escribir en el registro. Entre 0 no hay resultado, y en algún otro caso sale un número que no cabe.',
      cuando:
        'Al ejecutar `div` o `idiv`, que dividen enteros. Una división con decimales no la provoca nunca.',
      despues: [
        'El procesador deja los registros como estaban, apunta la dirección de la división y entra en el núcleo por la puerta 0.',
        'Linux manda la señal 8, `SIGFPE`, con el motivo y con la dirección de la instrucción.',
        'Si el programa no la atiende, muere. Si la atiende y vuelve sin cambiar nada, la división se repite y vuelve a fallar.',
      ],
      sinEllo:
        'El programa seguiría con un número inventado. Es lo que hace RISC-V, que devuelve un −1 y no avisa. Sus autores no quisieron que esta fuera la única operación con números capaz de saltar al núcleo.',
      casos: [
        {
          cuando: 'Divide entre 0',
          pasa: 'La dirección de vuelta es la de la propia división.',
          visto: vuelta('1 / 0: SIGFPE, código 1, vuelta a +0'),
        },
        {
          cuando: 'Divide el entero más pequeño, −2 147 483 648, entre −1',
          pasa: 'El resultado sería 2 147 483 648, uno más que el mayor que cabe en 32 bits. Es la misma excepción y la misma señal, aunque no haya ningún 0.',
          visto: vuelta('INT_MIN / -1: SIGFPE, código 1, vuelta a +0'),
        },
        {
          cuando: 'Divide 1,0 entre 0,0, con decimales',
          pasa: 'No hay excepción. El resultado es infinito, que en coma flotante es un valor como otro cualquiera.',
          visto: vuelta('1.0 / 0.0: sigue, y da inf'),
        },
      ],
      relaciones: [
        {
          con: 'pagina',
          explicacion:
            'Las dos dejan el programa listo para repetir la instrucción. En esta no hay nada que el núcleo pueda arreglar antes.',
        },
        {
          con: 'division/Lo que recibe el programa',
          explicacion: 'De dónde sale ese nombre, que habla de otra cosa.',
        },
      ],
      citas: [
        { recurso: SDM, lugar: '«Event 0», pág. 7-25' },
        { recurso: 'riscv-2026-isa-spec', lugar: '§4.5.2 y tabla 22' },
      ],
      celdas: [
        {
          columna: 'Lo que recibe el programa',
          causa:
            'El procesador dice «0» y nada más. El nombre lo pone el núcleo, que tiene pocas señales y reparte entre ellas muchas excepciones. A las de las cuentas les toca `SIGFPE`, de *floating-point exception*.',
          cuando:
            'Cada vez que un programa divide mal dos enteros. El código que acompaña a la señal dice cuál de las cuentas ha fallado, y aquí es el 1, `FPE_INTDIV`.',
          casos: [
            {
              cuando: 'El programa la atiende y mira los datos que trae',
              pasa: 'Encuentra el código y la dirección de la división.',
              visto: fallo('--- SIGFPE {si_signo=SIGFPE, si_code=FPE_INTDIV, si_addr=‹A›} ---'),
            },
          ],
          relaciones: [
            {
              con: 'proteccion/Lo que recibe el programa',
              explicacion: 'Otro nombre que despista, por el mismo motivo.',
            },
          ],
          citas: [],
        },
      ],
    },
    {
      id: 'parada',
      rotulo: '3',
      nombre: 'Excepción 3, punto de parada',
      causa:
        'Alguien ha escrito `int3` donde quería que el programa se parase. Suele ser un depurador, que cambia el primer byte de una instrucción por este, el `0xCC`, y se guarda el que había.',
      cuando:
        'Cuando el programa pasa por ese punto, todas las veces que pase. La instrucción ocupa un solo byte para que quepa encima de cualquier otra.',
      despues: [
        'El procesador da la instrucción por hecha, apunta la dirección de la siguiente y entra en el núcleo por la puerta 3.',
        'Linux prepara la señal 5, `SIGTRAP`. Si hay un depurador, para el programa y le avisa a él.',
        'El depurador enseña lo que haga falta. Para seguir devuelve el byte original a su sitio y resta uno a la dirección, y así el programa ejecuta la instrucción que le habían quitado.',
      ],
      sinEllo:
        'Para detener un programa en una línea habría que ejecutarlo instrucción a instrucción, mirando cada vez si ya ha llegado. El procesador tiene también unos registros para vigilar direcciones, pero son pocos.',
      casos: [
        {
          cuando: 'Nadie está depurando',
          pasa: 'La señal le llega al programa, que muere si no la espera.',
          visto: fallo('+++ killed by SIGTRAP (core dumped) +++'),
        },
        {
          cuando: 'El programa la atiende y mira a dónde iba a volver',
          pasa: 'Un byte más allá de `int3`. Es la única de las cinco que no apunta a su propia instrucción.',
          visto: vuelta('int3: SIGTRAP, código 128, vuelta a +1'),
        },
      ],
      relaciones: [
        {
          con: 'no-existe',
          explicacion:
            'Las dos se pueden escribir a propósito. `int3` es para parar y seguir, y `ud2` para que no se siga.',
        },
        {
          con: 'division',
          explicacion: 'Aquella se anuncia antes de hacer la instrucción y esta, después.',
        },
      ],
      citas: [{ recurso: SDM, lugar: '«Event 3», pág. 7-29' }],
    },
    {
      id: 'no-existe',
      rotulo: '6',
      nombre: 'Excepción 6, instrucción que no existe',
      causa:
        'Los bytes que tocaba ejecutar no son ninguna instrucción de este procesador. `ud2` son dos bytes reservados para que eso ocurra siempre.',
      cuando:
        'Al llegar a esos bytes. Pasa cuando el programa salta a donde no hay código, y también cuando se compiló para un procesador más nuevo que el tuyo.',
      despues: [
        'El procesador no ejecuta nada, apunta la dirección de esos bytes y entra en el núcleo por la puerta 6.',
        'Linux manda la señal 4, `SIGILL`, con esa dirección.',
        'El programa muere si no la atiende.',
      ],
      sinEllo:
        'El procesador tendría que hacer algo con unos bytes que nadie ha definido, y cada modelo haría una cosa. Tampoco se podrían añadir instrucciones nuevas sin que los modelos viejos las confundieran con otra cosa.',
      casos: [
        {
          cuando: 'Ejecuta `ud2`',
          pasa: 'La vuelta apunta a ella misma, así que repetir no sirve de nada.',
          visto: vuelta('ud2: SIGILL, código 2, vuelta a +0'),
        },
        {
          cuando: 'El procesador se la encuentra al adelantarse por un camino que luego no se toma',
          pasa: 'No hay excepción. Solo cuenta cuando le llega el turno de verdad.',
          visto: null,
        },
        {
          cuando: 'La instrucción existe y no tiene permiso para usarla',
          pasa: 'Es otra excepción, la 13.',
          visto: vuelta('hlt: SIGSEGV, código 128, vuelta a +0'),
        },
      ],
      relaciones: [
        {
          con: 'proteccion',
          explicacion: 'Esta dice «no sé qué es esto». La 13 dice «sé lo que es y tú no puedes».',
        },
        { con: 'parada', explicacion: 'La otra que se escribe adrede en el código.' },
      ],
      citas: [{ recurso: SDM, lugar: '«Event 6», pág. 7-32' }],
    },
    {
      id: 'proteccion',
      rotulo: '13',
      nombre: 'Excepción 13, protección general',
      causa:
        'El programa ha roto una regla de permisos que no es de memoria paginada. `hlt` para el procesador hasta la siguiente interrupción, y eso solo puede hacerlo el nivel 0.',
      cuando:
        'Al ejecutar una instrucción reservada desde el nivel 3, y en una lista larga de casos más. El manual llena con ellos más de una página.',
      despues: [
        'El procesador deja la instrucción sin hacer y entra en el núcleo por la puerta 13, con un código de error que aquí vale 0.',
        'El núcleo mira si es uno de los pocos casos que contesta él. Si no lo es, manda la señal 11, `SIGSEGV`.',
        'El programa muere si no la atiende.',
      ],
      sinEllo:
        'Cualquier programa podría dormir el procesador, apagarle las interrupciones o cambiar la tabla de puertas, y no quedaría ningún núcleo que proteger.',
      casos: [
        {
          cuando: 'Ejecuta `hlt` en el nivel 3',
          pasa: 'Recibe `SIGSEGV`, con un código que solo dice que la señal viene del núcleo.',
          visto: vuelta('hlt: SIGSEGV, código 128, vuelta a +0'),
        },
        {
          cuando: 'Lee la dirección `0x8000000000000000`, que en x86-64 no es válida',
          pasa: 'También es la 13, aunque sea una lectura. La dirección está tan mal escrita que el procesador ni la busca en el mapa.',
          visto: vuelta('leer 0x8000000000000000: SIGSEGV, código 128, vuelta a +0'),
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
      relaciones: [
        { con: 'pagina', explicacion: 'Reciben la misma señal. Se distinguen por la dirección que trae.' },
        { con: 'no-existe', explicacion: 'Allí la instrucción no existe y aquí falta permiso.' },
      ],
      citas: [{ recurso: SDM, lugar: '«Event 13», págs. 7-44 y 7-45' }],
      celdas: [
        {
          columna: 'Lo que recibe el programa',
          causa:
            'El procesador no cuenta qué dirección ha tenido la culpa, porque en casi todos los casos no hay ninguna. El núcleo tampoco se la inventa.',
          cuando: 'En todas las 13 que acaban en señal.',
          casos: [
            {
              cuando: '`strace` enseña la señal',
              pasa: 'El motivo es `SI_KERNEL` y donde iría la dirección hay un `NULL`.',
              visto: fallo('--- SIGSEGV {si_signo=SIGSEGV, si_code=SI_KERNEL, si_addr=NULL} ---'),
            },
            {
              cuando: 'El programa lee de verdad la dirección 0',
              pasa: 'También sale `NULL`, y ahí sí es la dirección. Hay que mirar el motivo, que es `SEGV_MAPERR`.',
              visto: fallo('--- SIGSEGV {si_signo=SIGSEGV, si_code=SEGV_MAPERR, si_addr=NULL} ---'),
            },
          ],
          relaciones: [
            {
              con: 'pagina/Lo que recibe el programa',
              explicacion: 'La misma señal, con una dirección que sí significa algo.',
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
        'El procesador ha buscado una dirección en el mapa del programa y no ha podido usarla. O la página no está puesta, o está y no se permite lo que quería hacer.',
      cuando:
        'Al leer, al escribir y al ir a buscar la siguiente instrucción. Es la más corriente de las cinco, y casi nunca es un error.',
      despues: [
        'El procesador deja la dirección en el registro `cr2` y, en un código de error, si la página faltaba, si era una escritura y quién la pedía. Entra en el núcleo por la puerta 14.',
        'El núcleo busca esa dirección en la lista de lo que le ha dado al programa. Si es suya y solo faltaba la página, la pone y la instrucción se repite.',
        'Si no es suya, o no puede hacer eso con ella, manda `SIGSEGV` con la dirección.',
      ],
      sinEllo:
        'El núcleo tendría que dar toda la memoria al prometerla. No podría esperar a que se use, ni copiar una página solo cuando alguien escribe en ella, ni guardar en el disco las que llevan tiempo sin tocarse.',
      casos: [
        {
          cuando: 'Es la primera escritura en una página prometida',
          pasa: 'El núcleo la pone y el programa no se entera.',
          visto: vuelta('escribir en una página nueva: sigue, excepciones: 1'),
        },
        {
          cuando: 'Lee la dirección 0',
          pasa: 'Allí no hay nada suyo. Código 1, que quiere decir que la dirección no está en el mapa.',
          visto: vuelta('leer la dirección 0: SIGSEGV, código 1, vuelta a +0, dirección 0'),
        },
        {
          cuando: 'Escribe encima de su propio código',
          pasa: 'La página está, pero es solo para leer. Código 2, el de los permisos.',
          visto: vuelta('escribir en el propio código: SIGSEGV, código 2, vuelta a +0, dirección que existe'),
        },
        {
          cuando: 'La dirección mala se la da al núcleo, dentro de una petición',
          pasa: 'No hay señal. El núcleo se da cuenta y contesta con un error, y el programa sigue vivo.',
          visto: { ejemplo: 'llamadas-al-sistema/puntero-malo', linea: 'ha devuelto -1 y sigo vivo' },
        },
      ],
      relaciones: [
        {
          con: 'proteccion',
          explicacion:
            'Una dirección bien escrita que no está en el mapa es la 14. Una mal escrita no llega al mapa y es la 13.',
        },
        {
          con: 'division',
          explicacion:
            'Repetir la instrucción solo sirve si antes se ha arreglado el motivo, y aquí se puede.',
        },
      ],
      citas: [{ recurso: SDM, lugar: '«Event 14» y fig. 7-11, págs. 7-47 a 7-50' }],
      celdas: [
        {
          columna: 'Lo que recibe el programa',
          causa:
            'El procesador ha dejado la dirección en `cr2`, y el núcleo la copia en la señal. Es la pista que usa un depurador para decir qué puntero estaba mal.',
          cuando: 'Solo si no hay arreglo. En los demás casos el programa no recibe nada.',
          casos: [
            {
              cuando: 'Toca 245 páginas de un bloque recién pedido',
              pasa: 'Se resuelven 244 excepciones y no le llega ni una señal. La primera página ya la había tocado `malloc`.',
              visto: {
                ejemplo: 'llamadas-al-sistema/sin-culpa',
                linea: '244 excepciones y ningún error',
              },
            },
            {
              cuando: 'No hay arreglo',
              pasa: 'Muere con `SIGSEGV`, salvo que la atienda.',
              visto: fallo('--- SIGSEGV {si_signo=SIGSEGV, si_code=SEGV_MAPERR, si_addr=NULL} ---'),
            },
          ],
          relaciones: [
            {
              con: 'proteccion/Lo que recibe el programa',
              explicacion: 'La misma señal sin ninguna dirección útil.',
            },
          ],
          citas: [{ recurso: SDM, lugar: '«Event 14», pág. 7-49' }],
        },
      ],
    },
  ],
};

export default tabla;
