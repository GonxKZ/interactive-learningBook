import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'manejador-de-interrupcion',
  nombre: 'manejador de interrupción',
  ingles: 'interrupt handler',
  variantes: ['manejador', 'manejadores', 'interrupt service routine', 'ISR', 'rutina de servicio'],
  necesidad:
    'Cuando un periférico avisa, alguien tiene que recoger la letra antes de que llegue la siguiente. El programa que estaba corriendo no sabe nada de letras.',
  definicion:
    'Función que el procesador ejecuta al atender una [[interrupcion|interrupción]]. Su dirección está en la [[tabla-de-vectores|tabla de vectores]], en la casilla de esa interrupción.',
  frontera:
    'No la llama nadie desde el programa, así que no recibe argumentos ni devuelve nada. Lo que tenga que contar lo deja escrito en una variable. Mientras corre, el programa principal está parado y no puede esperar a que este haga algo.',
  falsosAmigos: [
    {
      palabra: 'handler',
      idioma: 'en',
      aclaracion:
        'En una interfaz gráfica o en un servidor web, *handler* es una función que alguien llama cuando hay un clic o una petición. La llama un bucle del propio programa, entre una tarea y la siguiente.',
    },
  ],
  lenguajes: {
    c: {
      como: 'En un Cortex-M es una función corriente, sin parámetros y con el nombre que espera la tabla de vectores. En otros procesadores hace falta un atributo del compilador, como `interrupt` en RISC-V.',
      codigo: 'void SysTick_Handler(void) { total = total + 1; }',
    },
    cpp: {
      como: 'Igual que en C, declarada `extern "C"` para que el compilador no le cambie el nombre.',
    },
    java: { noExiste: 'El programa corre sobre un sistema operativo, y las interrupciones las atiende él.' },
    python: {
      noExiste:
        'En un PC las atiende el sistema operativo. MicroPython, que corre en microcontroladores, sí deja poner una función como manejador de una pata.',
    },
    rust: {
      como: 'Con las bibliotecas `cortex-m-rt` y las de cada chip, una función con el atributo `#[interrupt]`.',
    },
    cuda: { noExiste: 'Las interrupciones de una GPU las atiende el controlador, en la CPU.' },
  },
  vecinos: [
    {
      termino: 'interrupcion',
      vinculo: 'presupone',
      explicacion: 'Es lo que la pone en marcha.',
    },
    {
      termino: 'tabla-de-vectores',
      vinculo: 'presupone',
      explicacion: 'De ahí saca el procesador la dirección a la que saltar.',
    },
    {
      termino: 'funcion',
      vinculo: 'es-un',
      explicacion: 'La compila el mismo compilador y con las mismas reglas que a las demás.',
    },
  ],
  citas: [
    { recurso: 'brown-2016-discovering-stm32', lugar: 'p. 157 y 158' },
    { recurso: 'valvano-2014-ebook-c12-interrupts', lugar: '§12.1' },
  ],
});
