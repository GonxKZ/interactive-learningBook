import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'leer-modificar-escribir',
  nombre: 'leer, modificar y escribir',
  ingles: 'read-modify-write',
  variantes: ['read-modify-write', 'RMW'],
  necesidad:
    'Se quiere cambiar un bit y la memoria solo se lee y se escribe por palabras enteras. Hay que llevarse la palabra, cambiarla y devolverla a su sitio, y mientras tanto la palabra sigue ahí, a la vista de los demás.',
  definicion:
    'Secuencia de tres pasos que cambia una parte de una palabra: se lee entera, se modifica la copia y se escribe entera de vuelta.',
  frontera:
    'Los tres pasos pueden ir en una sola línea de C, como `r |= 1`, y hasta en una sola instrucción, como el `incl` de x86, y seguir siendo tres para otro núcleo. Solo dejan de poder interrumpirse por medio si el procesador ofrece una operación atómica y el programa la usa.',
  falsosAmigos: [
    {
      palabra: 'atomic RMW',
      idioma: 'en',
      aclaracion:
        'En los libros de concurrencia, *read-modify-write* suele llevar delante *atomic* y nombra la operación indivisible. Sin esa palabra, no promete nada.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Lo hacen `|=`, `+=`, `++` y las demás asignaciones compuestas. Sobre un tipo atómico son una operación indivisible. Sobre uno `volatile` son una lectura y una escritura separadas.',
      codigo: 'GPIOC->ODR |= 1u << 8;',
    },
    cpp: {
      como: 'Igual que en C. Desde C++20, `++` y `--` sobre un `volatile` están obsoletos porque esconden que son dos accesos.',
    },
    java: {
      como: 'Un `volatile int` incrementado con `++` tampoco es indivisible. Para eso está `AtomicInteger`.',
    },
    python: {
      como: 'Una asignación como `x += 1` son varias instrucciones de la máquina virtual, y otro hilo puede entrar entre ellas.',
    },
    rust: {
      como: 'Los tipos atómicos tienen métodos con nombre propio, como `fetch_add`. Con `read_volatile` y `write_volatile` los dos accesos quedan a la vista.',
    },
    cuda: {
      como: 'Hay funciones atómicas para hacerlo sin que se cuele otro hilo, como `atomicAdd`. Un `+=` corriente son tres pasos.',
    },
  },
  vecinos: [
    {
      termino: 'volatile',
      vinculo: 'se-distingue-de',
      explicacion:
        '`volatile` obliga a hacer la lectura y la escritura. No impide que alguien se cuele entre ellas.',
    },
    {
      termino: 'registro-de-periferico',
      vinculo: 'presupone',
      explicacion:
        'Muchos registros vienen preparados para evitarla, con bits que se ponen o se borran con una sola escritura.',
    },
  ],
  citas: [
    { recurso: 'arm-2010-cortex-m4-dgug', lugar: '§2.2.5 y §2.2.7' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§D.5' },
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§5.3.10.4.3' },
  ],
});
