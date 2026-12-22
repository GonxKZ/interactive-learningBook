import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'volatile',
  nombre: '`volatile`',
  ingles: 'volatile',
  variantes: [],
  necesidad:
    'El compilador quita las lecturas que cree repetidas y las escrituras que nadie va a mirar. Con un registro de un periférico, cada lectura puede dar una cosa distinta y cada escritura hace algo. Hacía falta una forma de decírselo.',
  definicion:
    'Palabra de C y de C++ que marca un [[objeto]] que puede cambiar, o hacer cambiar otras cosas, por caminos que el compilador no ve. Cada acceso que el programa hace a él se tiene que hacer, y en el orden en que está escrito respecto a los demás accesos `volatile`.',
  frontera:
    'No dice nada de los accesos a los demás objetos, que se pueden mover alrededor. No hace indivisible un `|=` ni un `++`. No ordena lo que hace el procesador ni sirve para que se comuniquen dos hilos. Qué cuenta exactamente como un acceso lo decide cada compilador.',
  falsosAmigos: [
    {
      palabra: 'volatile',
      idioma: 'en',
      aclaracion:
        'El `volatile` de Java comparte el nombre y promete más. Escribir un campo `volatile` y leerlo después desde otro hilo los sincroniza.',
    },
    {
      palabra: 'memoria volátil',
      idioma: 'es',
      aclaracion:
        'Es la que pierde lo que guarda al quedarse sin corriente, como la SRAM. No tiene relación con la palabra de C.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Es un calificador de tipo, como `const`. Lo lleva el objeto o aquello a lo que apunta un puntero, según en qué lado del asterisco se escriba.',
      codigo: '#define USART1_SR (*(volatile uint32_t *)0x40013800)',
    },
    cpp: {
      como: 'Como en C. C++20 declaró obsoletos varios usos que engañan, y C++23 rehabilitó las asignaciones compuestas, como `|=`.',
    },
    java: {
      como: 'Es un modificador de campo y sirve para comunicar hilos. Lo que se escribe antes de escribir el campo lo ve quien después lo lee.',
    },
    python: {
      noExiste:
        'El lenguaje no tiene nada parecido. Para llegar a un registro hace falta una biblioteca escrita en C.',
    },
    rust: {
      como: 'Lo volátil es cada acceso, y no la variable: `core::ptr::read_volatile` y `core::ptr::write_volatile`.',
      codigo: 'let estado = unsafe { read_volatile(0x4001_3800 as *const u32) };',
    },
    cuda: {
      como: 'Se admite por compatibilidad. La guía de NVIDIA dice que no sirve para comunicar hilos ni para hablar con registros, porque la tarjeta puede hacer más accesos o menos de los que se piden.',
    },
  },
  vecinos: [
    {
      termino: 'registro-de-periferico',
      vinculo: 'presupone',
      explicacion: 'Se inventó para que los controladores de dispositivo se pudieran escribir en C.',
    },
    {
      termino: 'objeto',
      vinculo: 'presupone',
      explicacion:
        'Un objeto corriente guarda lo último que se escribió en él. Uno `volatile` avisa de que puede no ser así.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.7.4.1, párr. 7 y 8' },
    { recurso: 'regehr-2010-nine-ways-volatile', lugar: 'errores 5 a 8' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§D.5' },
    { recurso: '09-2026-jls27', lugar: '§17.4.4' },
    { recurso: 'rust-2026-embedded-book', lugar: '«Volatile Accesses»' },
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§5.3.10.4.3' },
  ],
});
