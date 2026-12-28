import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'biblioteca-estatica',
  nombre: 'biblioteca estática',
  ingles: 'static library',
  variantes: ['bibliotecas estáticas', 'static library', 'archivo de biblioteca'],
  necesidad:
    'Un conjunto de funciones que usan muchos programas son decenas de archivos objeto. Hay que poder repartirlos juntos sin que cada programa cargue con todos.',
  definicion:
    'Un archivo, con nombre acabado en `.a`, que guarda varios [[archivo-objeto|archivos objeto]] y un índice con los nombres que define cada uno. El [[enlazador]] copia al ejecutable los que hacen falta.',
  frontera:
    'Se copian objetos enteros, no funciones sueltas. Y una vez enlazado, el programa ya no depende de ella. Si se corrige un fallo en la biblioteca, hay que volver a enlazar cada programa que la use.',
  falsosAmigos: [
    {
      palabra: 'archivo',
      idioma: 'es',
      aclaracion: 'En inglés se llama *archive*, que es un archivo de los de guardar papeles. No es *file*.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Se hace con `ar rcs libcosas.a uno.o dos.o` y se usa con `-lcosas` detrás de los objetos que la necesitan.',
    },
    cpp: {
      como: 'Igual que en C. Con plantillas suele haber poco que guardar, porque van en las cabeceras.',
    },
    java: { noExiste: 'Un `.jar` también junta archivos compilados, pero se abre al ejecutar.' },
    python: { noExiste: 'Los módulos se cargan al ejecutar.' },
    rust: {
      como: 'Un `.rlib` es un `.a` con información de los tipos añadida. Es lo que se usa entre paquetes si no se pide otra cosa.',
    },
    cuda: { como: '`nvcc -lib` hace una que lleva el código de la CPU y el de la GPU.' },
  },
  vecinos: [
    {
      termino: 'biblioteca-compartida',
      vinculo: 'alternativa-a',
      explicacion: 'La compartida no se copia. Se busca al arrancar, y la misma sirve a todos los programas.',
    },
    {
      termino: 'enlazador',
      vinculo: 'presupone',
      explicacion: 'Solo él la abre. Al ejecutar no hace falta.',
    },
  ],
  citas: [
    { recurso: '06-2007-taylor-linkers-complete-20-parts', lugar: 'parte 11' },
    { recurso: '06-2026-gnu-ld-linker-manual', lugar: '§2.1, «-l»' },
  ],
});
