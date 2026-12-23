import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'direccion-de-vuelta',
  nombre: 'dirección de vuelta',
  ingles: 'return address',
  variantes: ['direcciones de vuelta', 'dirección de retorno'],
  necesidad:
    'A una función se la llama desde muchos sitios, así que no puede llevar escrito a dónde tiene que volver.',
  definicion:
    '[[direccion|Dirección]] de la instrucción que va justo detrás de la llamada, por donde sigue el programa cuando la función termina.',
  frontera:
    'En x86-64, `call` la apila. En AArch64 y RISC-V queda en un registro, `x30` o `ra`, y solo va a la pila si la función llama a otra. `ret` no comprueba que sea la buena: vuelve a lo que encuentre.',
  falsosAmigos: [
    {
      palabra: 'valor de retorno',
      idioma: 'es',
      aclaracion:
        'El valor de retorno es el resultado de la función. La dirección de vuelta es el sitio al que se regresa.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'contador-de-programa',
      vinculo: 'presupone',
      explicacion: 'Al volver, su valor es esta dirección.',
    },
    { termino: 'marco-de-llamada', vinculo: 'parte-de', explicacion: 'En x86-64 está en todos los marcos.' },
  ],
  citas: [
    { recurso: 'cmu-15213-2015-07-machine-procedures', lugar: 'diapositiva 9' },
    { recurso: 'riscv-2022-elf-psabi', lugar: '§1.1, tabla 1' },
  ],
});
