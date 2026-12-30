import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'abi',
  nombre: 'ABI',
  ingles: 'application binary interface',
  variantes: ['interfaz binaria de aplicación', 'application binary interface'],
  necesidad:
    'Dos trozos de programa compilados en días distintos, con compiladores distintos, tienen que poder llamarse. En las instrucciones ya no quedan nombres ni tipos que comparar, solo registros y distancias.',
  definicion:
    'Lo que tienen que respetar dos programas ya compilados para funcionar juntos. Fija cuánto mide y cómo se alinea cada tipo, dónde va cada campo, en qué registros viajan los argumentos y el resultado, cómo se escribe cada nombre y cómo se propaga una excepción.',
  frontera:
    'No la fija la norma del lenguaje. La de C es cosa de cada plataforma, y la de C++ va encima. Una biblioteca tiene además la suya, que son las decisiones concretas que han quedado dentro de los programas que la usan, como el orden de los campos de una `struct` pública.',
  falsosAmigos: [
    {
      palabra: 'ABI estable',
      idioma: 'es',
      aclaracion:
        'Quiere decir que quien la mantiene ha prometido no cambiarla. Que el código siga compilando no demuestra que lo sea.',
    },
  ],
  lenguajes: {
    c: { como: 'La da el documento de la plataforma, como la de System V para x86-64, que usa Linux.' },
    cpp: {
      como: 'En Linux y macOS, la de Itanium encima de la de C. En Windows, la de Microsoft, que decora los nombres de otra manera.',
    },
    java: {
      noExiste:
        'Entre clases manda el formato del archivo `.class`, que guarda los nombres de los campos y no sus posiciones. La ABI de C aparece al llamar a una biblioteca nativa.',
    },
    python: {
      como: 'La tiene CPython para los módulos escritos en C, con una parte que se conserva entre versiones.',
    },
    rust: {
      como: 'La suya no es estable y puede cambiar con cada compilador. Para hablar con otros se pide la de C.',
      codigo: '#[repr(C)]\nstruct Punto {\n    x: f32,\n    y: f32,\n}',
    },
    cuda: {
      como: 'El PTX, el ensamblador intermedio de NVIDIA, la deja escondida a propósito. Cada función declara lo que recibe y devuelve, y el traductor elige los registros.',
    },
  },
  vecinos: [
    {
      termino: 'convencion-de-llamada',
      vinculo: 'presupone',
      explicacion: 'Es la parte que habla de registros y de pila.',
    },
    {
      termino: 'decoracion-de-nombres',
      vinculo: 'presupone',
      explicacion: 'En C++, los dos lados tienen que escribir igual el nombre de una función.',
    },
  ],
  citas: [
    { recurso: '06-2026-itanium-cxx-abi', lugar: '§1' },
    { recurso: 'system-v-2025-amd64-psabi', lugar: '§3.1 y §3.2' },
    { recurso: '09-2026-jvms27', lugar: '§5.1' },
    { recurso: '17-2026-nvidia-ptx-isa-9-5', lugar: '§7' },
  ],
});
