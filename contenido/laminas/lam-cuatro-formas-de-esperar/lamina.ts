import type { Lamina } from '#dominio/anatomia/lamina.ts';

const CPP = '07-spec-2023-wg21-cpp23-n4950';
const MAN = 'linux-2026-man7-futex';

const lamina: Lamina = {
  id: 'lam-cuatro-formas-de-esperar',
  titulo: 'Qué hace cada uno hasta que llega el aviso',
  pregunta: '¿Qué mira quien espera, dónde se duerme y qué tiene que hacer quien avisa para que se entere?',
  omite: [
    'Se dibuja un hilo que espera y otro que avisa, una sola vez.',
    'Lo que gira antes de dormir es lo que hace GCC 15 en Linux. Otras bibliotecas giran más, o nada.',
  ],
  fuentes: [
    { recurso: CPP, lugar: '§33.5.6, §33.7.4 y §33.8' },
    { recurso: MAN, lugar: 'DESCRIPTION' },
  ],
  piezas: [
    {
      id: 'girar',
      padre: null,
      nombre: 'Girar',
      categoria: 'implementacion',
      queEs: 'Lee la variable una y otra vez hasta que cambia.',
      porQue: 'Se entera enseguida, y no hace falta que intervenga nadie más.',
      sinElla: 'Cualquier otra manera tarda más en enterarse.',
      detalle: ['Ocupa un procesador todo el rato. En un segundo de espera se gasta un segundo entero.'],
    },
    {
      id: 'girar/variable',
      padre: 'girar',
      nombre: 'La variable',
      categoria: 'implementacion',
      queEs: 'Un atómico. Quien avisa escribe en él y ya ha terminado.',
      porQue: 'Mientras nadie escriba, cada lectura sale de la caché del núcleo que pregunta.',
    },
    {
      id: 'atomico',
      padre: null,
      nombre: 'Dormir sobre un atómico',
      ingles: 'atomic wait',
      categoria: 'norma',
      queEs: '`wait(viejo)` vuelve cuando la variable ya no vale lo que valía.',
      porQue: 'La misma variable sirve para saber si hay que esperar y para dormirse.',
      sinElla: 'Haría falta un cerrojo solo para poder esperar.',
      cita: { recurso: CPP, lugar: '§33.5.6' },
    },
    {
      id: 'atomico/gira-un-poco',
      padre: 'atomico',
      nombre: 'Un rato mirando',
      categoria: 'implementacion',
      queEs:
        'Mira dieciséis veces antes de dormirse. En las doce primeras hace una pausa, y en las otras cede el procesador.',
      porQue: 'Si el aviso llega enseguida, se ahorra ir al núcleo.',
    },
    {
      id: 'atomico/futex',
      padre: 'atomico',
      nombre: 'Dormido en el núcleo',
      categoria: 'implementacion',
      queEs: 'Una llamada a `futex` con la dirección de la variable y el valor que tenía.',
      porQue: 'El núcleo compara antes de dormirlo, y así el aviso no se cuela entre medias.',
      sinElla: 'Se podría dormir después del último aviso.',
      termino: 'futex',
      cita: { recurso: MAN, lugar: 'DESCRIPTION' },
    },
    {
      id: 'semaforo',
      padre: null,
      nombre: 'Un semáforo',
      ingles: 'semaphore',
      categoria: 'norma',
      queEs: 'Baja la cuenta en uno, y si está a cero espera.',
      porQue: 'La cuenta guarda los avisos. Da igual que lleguen antes que quien espera.',
      sinElla: 'Tres avisos seguidos valdrían por uno.',
      termino: 'semaforo',
      cita: { recurso: CPP, lugar: '§33.8.3, párr. 1' },
    },
    {
      id: 'semaforo/cuenta',
      padre: 'semaforo',
      nombre: 'La cuenta',
      categoria: 'implementacion',
      queEs: 'Un entero atómico. Por dentro se espera sobre él como en la fila de arriba.',
      porQue: 'Quien avisa la sube, y solo llama al núcleo si puede haber alguien dormido.',
    },
    {
      id: 'condicion',
      padre: null,
      nombre: 'Una variable de condición',
      ingles: 'condition variable',
      categoria: 'norma',
      queEs: 'Suelta el cerrojo y se duerme, y al despertar lo vuelve a coger.',
      porQue: 'Sirve para esperar cualquier cosa que se pueda preguntar, aunque sean tres variables.',
      sinElla: 'Lo que se espera tendría que caber en un entero.',
      termino: 'variable-de-condicion',
      cita: { recurso: CPP, lugar: '§33.7.4, párr. 8' },
    },
    {
      id: 'condicion/dato',
      padre: 'condicion',
      nombre: 'Lo que se espera',
      categoria: 'implementacion',
      queEs: 'Una variable corriente, protegida por el cerrojo.',
      porQue: 'La variable de condición no se acuerda de nada, y esta sí.',
      sinElla: 'Un aviso que llegara antes de tiempo se perdería.',
    },
    {
      id: 'condicion/cerrojo',
      padre: 'condicion',
      nombre: 'El cerrojo',
      categoria: 'implementacion',
      queEs: 'Lo tienen que coger los dos, quien mira y quien avisa.',
      porQue: 'Así nadie cambia el dato entre que se mira y que se duerme.',
      sinElla: 'Habría un hueco en el que se pierde el aviso.',
      termino: 'mutex',
    },
    {
      id: 'condicion/cola',
      padre: 'condicion',
      nombre: 'Los que duermen',
      categoria: 'implementacion',
      queEs: 'Los hilos que esperan en ella. `notify_one` despierta a uno, y `notify_all`, a todos.',
      porQue:
        'En la biblioteca de C de Linux se duermen sin haber girado, y por eso sale una siesta por aviso.',
    },
  ],
  relaciones: [
    {
      tipo: 'precede',
      desde: 'atomico/gira-un-poco',
      hacia: 'atomico/futex',
      explicacion: 'Solo se duerme si en ese rato no ha cambiado nada.',
    },
    {
      tipo: 'equivale',
      desde: 'girar/variable',
      hacia: 'atomico',
      explicacion: 'Es el mismo atómico. Lo que cambia es qué se hace mientras no cambia.',
    },
    {
      tipo: 'necesita',
      desde: 'semaforo/cuenta',
      hacia: 'atomico',
      explicacion: 'En GCC, un semáforo es una cuenta atómica y una espera sobre ella.',
    },
    {
      tipo: 'controla',
      desde: 'condicion/dato',
      hacia: 'condicion/cola',
      explicacion: 'Se entra a dormir si el dato dice que no, y al despertar se le vuelve a preguntar.',
    },
    {
      tipo: 'necesita',
      desde: 'condicion/dato',
      hacia: 'condicion/cerrojo',
      explicacion: 'Se lee y se escribe siempre con él cogido.',
    },
    {
      tipo: 'compite',
      desde: 'girar',
      hacia: 'condicion',
      explicacion:
        'Una gasta procesador y se entera al momento. La otra no gasta nada, y hay que despertarla.',
    },
  ],
  recorridos: [
    {
      id: 'llega-el-aviso',
      titulo: 'Llega el aviso',
      pasos: [
        { pieza: 'girar/variable', texto: 'La línea cambia y el que gira lo ve en su siguiente lectura.' },
        { pieza: 'atomico/futex', texto: 'Si ya dormía, quien avisa entra en el núcleo para despertarlo.' },
        { pieza: 'semaforo/cuenta', texto: 'La cuenta sube a uno. Quien esperaba la baja y sigue.' },
        { pieza: 'condicion/cerrojo', texto: 'Quien avisa coge el cerrojo, cambia el dato y lo suelta.' },
        { pieza: 'condicion/cola', texto: 'El dormido despierta y tiene que volver a coger el cerrojo.' },
        { pieza: 'condicion/dato', texto: 'Con él cogido, mira otra vez.' },
      ],
    },
    {
      id: 'el-aviso-llega-antes',
      titulo: 'El aviso llega antes que quien espera',
      pasos: [
        { pieza: 'girar/variable', texto: 'La variable ya ha cambiado. No se da ni una vuelta.' },
        { pieza: 'atomico', texto: 'Ya no vale lo de antes, y `wait` vuelve sin dormirse.' },
        { pieza: 'semaforo/cuenta', texto: 'La cuenta vale uno. La baja y sigue.' },
        {
          pieza: 'condicion/dato',
          texto: 'El dato dice que sí, y no se llega a llamar a `wait`. Sin él, dormiría para siempre.',
        },
      ],
    },
  ],
};

export default lamina;
