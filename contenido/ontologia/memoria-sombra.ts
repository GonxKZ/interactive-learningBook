import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'memoria-sombra',
  nombre: 'memoria sombra',
  ingles: 'shadow memory',
  variantes: ['shadow memory', 'byte de sombra', 'bytes de sombra', 'valor sombra', 'valores sombra'],
  necesidad:
    'Para saber si un acceso es bueno hay que tener apuntado qué se puede tocar, y el apunte tiene que encontrarse enseguida, porque se consulta antes de cada lectura y de cada escritura.',
  definicion:
    'Zona de memoria en la que una herramienta guarda una nota sobre cada trozo de la memoria del programa, colocada de manera que a partir de una [[direccion|dirección]] se calcule dónde está la suya.',
  frontera:
    'No es una copia de los datos. El byte de sombra de AddressSanitizer dice cuántos de otros ocho se pueden tocar, y nada de lo que hay en ellos. Tampoco la ve el programa, salvo que vaya a buscarla a propósito.',
  falsosAmigos: [
    {
      palabra: 'shadow stack',
      idioma: 'en',
      aclaracion:
        'La pila sombra es otra defensa, que guarda una segunda copia de las direcciones de retorno para ver si alguien las ha cambiado.',
    },
    {
      palabra: 'shadowing',
      idioma: 'en',
      aclaracion:
        'Es que una variable tape a otra con el mismo nombre. Con la memoria sombra solo comparte la palabra.',
    },
  ],
  lenguajes: {
    c: {
      como: 'En x86-64, AddressSanitizer guarda la nota de la dirección `p` en `(p >> 3) + 0x7fff8000`.',
      codigo: 'unsigned char *nota = (unsigned char *)(((uintptr_t)p >> 3) + 0x7fff8000);',
    },
    cpp: { como: 'La misma que en C, porque la ponen el compilador y su biblioteca.' },
    java: {
      noExiste:
        'La máquina virtual sabe dónde empieza y cuánto mide cada objeto, y lo comprueba con los datos que guarda en él.',
    },
    python: {
      noExiste: 'Cada objeto lleva su tipo y su tamaño, y el intérprete los mira en cada operación.',
    },
    rust: {
      como: 'La misma que en C cuando se compila con `-Zsanitizer=address`. Un programa sin `unsafe` no suele necesitarla.',
    },
    cuda: {
      noExiste:
        'El lenguaje no trae ninguna. `compute-sanitizer` vigila los accesos de la tarjeta desde fuera del programa.',
    },
  },
  vecinos: [
    {
      termino: 'zona-roja',
      vinculo: 'se-distingue-de',
      explicacion:
        'La zona roja está en la memoria del programa, entre los bloques. La sombra es donde se apunta que no se puede tocar.',
    },
    {
      termino: 'puntero-etiquetado',
      vinculo: 'se-distingue-de',
      explicacion:
        'Con punteros etiquetados sigue habiendo sombra, pero guarda una etiqueta que se compara con la del puntero.',
    },
  ],
  citas: [
    { recurso: '04-paper-2012-serebryany-asan-2012', lugar: '§2.1 y §3.1, págs. 1 a 3' },
    { recurso: '04-paper-2007-nethercote-valgrind-2007', lugar: '§1.2, pág. 1' },
  ],
});
