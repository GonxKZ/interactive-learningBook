import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'codigo-de-salida',
  nombre: 'código de salida',
  ingles: 'exit status',
  variantes: ['código de salida', 'exit status', 'exit code'],
  necesidad:
    'Un programa suele arrancarlo otro, que necesita saber si ha ido bien. Lo que escribe en la pantalla está hecho para que lo lean personas, y a un programa le cuesta entenderlo.',
  definicion:
    'Número que un programa entrega al sistema cuando termina, para quien lo puso en marcha. Por costumbre, 0 quiere decir que todo ha ido bien y cualquier otro valor, que ha pasado algo.',
  frontera:
    'En Linux, quien lo recibe con `echo $?` ve solo un byte, así que no sirve para devolver un resultado grande. Y si al programa lo ha matado el sistema, el número que enseña la terminal lo pone ella.',
  falsosAmigos: [
    {
      palabra: 'resultado',
      idioma: 'es',
      aclaracion:
        'El resultado de un programa es lo que calcula. El código de salida solo dice cómo ha terminado.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Es lo que devuelve `main`, o lo que se le da a `exit`.',
      codigo: 'int main(void) {\n  return 0;\n}',
    },
    cpp: {
      como: 'Igual que en C. Si una excepción se escapa de `main`, el programa termina mal y no llega a devolver nada.',
    },
    java: {
      como: '`main` no devuelve nada. Se da con `System.exit(2)`, y si no se llama vale 0, o 1 si una excepción acaba con el hilo principal.',
    },
    python: {
      como: 'Se da con `sys.exit(2)`. Una excepción que nadie recoge lo deja en 1.',
    },
    rust: {
      como: '`main` puede devolver un `ExitCode`. Si devuelve un `Err`, sale 1, y si el programa entra en pánico, 101.',
    },
    cuda: {
      como: 'Lo da la parte de CPU, como en C++. Un fallo en la GPU no lo cambia si el programa no lo comprueba.',
    },
  },
  vecinos: [
    {
      termino: 'funcion',
      vinculo: 'presupone',
      explicacion: 'En C es, sin más, lo que devuelve la función `main`.',
    },
  ],
  citas: [
    {
      recurso: '04-especificacion-2024-wg14-c23-n3220',
      lugar: '§5.1.2.3.4, párr. 1',
    },
    {
      recurso: '04-libro-2026-beej-c',
      lugar: '§18.2',
    },
  ],
});
