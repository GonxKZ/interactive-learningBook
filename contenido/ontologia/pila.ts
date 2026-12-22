import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'pila',
  nombre: 'pila',
  ingles: 'call stack',
  variantes: ['pilas'],
  necesidad:
    'Una función que llama a otra tiene que guardar a dónde volver y lo que llevaba entre manos, y no se sabe cuántas llamadas habrá a medias.',
  definicion:
    'Zona de la memoria de un programa donde lo último que se guarda es lo primero que se recoge. Ahí van las [[direccion-de-vuelta|direcciones de vuelta]], los registros guardados y las variables locales que necesitan memoria.',
  frontera:
    'Son bytes corrientes. Lo que la hace una pila es un registro que dice hasta dónde está ocupada. En las tres ABI de este libro crece hacia las direcciones bajas. Tiene un tamaño máximo, y al quitar algo de ella los bytes se quedan donde estaban hasta que se escribe encima.',
  falsosAmigos: [
    {
      palabra: 'stack',
      idioma: 'en',
      aclaracion:
        'También se llama *stack* a la estructura de datos con las operaciones de apilar y desapilar. Esta es un uso concreto de esa idea.',
    },
    { palabra: 'batería', idioma: 'es', aclaracion: 'En inglés, la pila que da corriente es *battery*.' },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'puntero-de-pila',
      vinculo: 'presupone',
      explicacion: 'Sin él no se sabe dónde está la cima.',
    },
    {
      termino: 'marco-de-llamada',
      vinculo: 'se-implementa-con',
      explicacion: 'La pila es una fila de marcos, uno por cada llamada que no ha terminado.',
    },
    { termino: 'memoria', vinculo: 'parte-de', explicacion: 'Ocupa un trozo de la memoria del programa.' },
  ],
  citas: [
    { recurso: 'system-v-2025-amd64-psabi', lugar: '§3.2.2' },
    { recurso: 'riscv-2022-elf-psabi', lugar: '§2.1' },
  ],
});
