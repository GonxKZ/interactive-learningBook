import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ejecutable',
  nombre: 'ejecutable',
  ingles: 'executable',
  variantes: ['ejecutables', 'executable'],
  necesidad:
    'Después de compilar hay dos archivos con el mismo programa, y solo uno se puede poner en marcha. Sin nombre para él es fácil cambiar el texto, olvidarse de compilar y no entender por qué nada cambia.',
  definicion:
    'Archivo con las instrucciones de un programa ya traducidas para un tipo de procesador, con sus datos iniciales y con lo que el sistema necesita saber para arrancarlo.',
  frontera:
    'Que esté traducido no significa que esté entero. Casi todos piden al arrancar bibliotecas que están en otros archivos, y si falta una no arrancan. Tampoco vale para cualquier máquina, solo para el procesador y el sistema para los que se compiló.',
  falsosAmigos: [
    {
      palabra: 'binario',
      idioma: 'es',
      aclaracion:
        'Se usa mucho como sinónimo, pero una foto también es un archivo binario y no se puede ejecutar.',
    },
  ],
  lenguajes: {
    c: {
      como: 'En Linux es un archivo en formato ELF. `gcc particulas.c -o particulas` lo escribe y le da permiso para ejecutarse.',
    },
    cpp: {
      como: 'Igual que en C.',
    },
    java: {
      como: 'No hay uno corriente. Se reparten archivos `.class` o `.jar` con *bytecode*, y el ejecutable que se pone en marcha es la máquina virtual, `java`.',
    },
    python: {
      como: 'No hay. Se reparte el texto, y el ejecutable que se pone en marcha es el intérprete, `python3`, que lo lee cada vez.',
    },
    rust: {
      como: '`cargo build` deja uno en `target/debug`, y con `--release`, otro optimizado en `target/release`.',
    },
    cuda: {
      como: 'Un ejecutable de CPU que lleva dentro, como datos, las instrucciones de la GPU. El controlador se las envía al arrancar.',
    },
  },
  vecinos: [
    {
      termino: 'codigo-fuente',
      vinculo: 'se-distingue-de',
      explicacion:
        'Si se cambia el código fuente y no se compila otra vez, el ejecutable sigue haciendo lo de antes.',
    },
  ],
  citas: [
    {
      recurso: '06-2026-gcc-using-gnu-compiler-collection',
      lugar: '§3.2',
    },
    {
      recurso: '04-especificacion-2024-wg14-c23-n3220',
      lugar: '§5.1.1.2',
    },
  ],
});
