import { describe, expect, it } from 'vitest';
import type { Efecto, Suceso } from './maquina.ts';
import { narrarSuceso } from './narracion.ts';

const llamada = (escrita: string, efecto: Efecto): Suceso => ({
  tipo: 'llamada',
  pid: 101,
  nombre: 'bash',
  llamada: escrita,
  efecto,
});

describe('cómo se cuenta cada llamada', () => {
  it.each<[string, Efecto, string]>([
    [
      'pipe(t)',
      { tipo: 'pipe', lectura: 3, escritura: 4 },
      'llama a `pipe(t)`. El núcleo crea una tubería y le da sus dos extremos, el 3 para leer y el 4 para escribir.',
    ],
    [
      'fork()',
      { tipo: 'fork', hijo: 102 },
      'llama a `fork()` y nace el proceso 102, que es otro bash con copias de los mismos descriptores.',
    ],
    [
      'close(4)',
      { tipo: 'close', fd: 4, ultimo: null },
      'llama a `close(4)` y suelta ese descriptor. Otros procesos conservan el suyo.',
    ],
    [
      'close(4)',
      { tipo: 'close', fd: 4, ultimo: 'escritura' },
      'llama a `close(4)` y suelta ese descriptor. Era el último extremo de escritura de esa tubería.',
    ],
    [
      'dup2(4, 1)',
      { tipo: 'dup2', de: 4, a: 1 },
      'llama a `dup2(4, 1)`. Ahora su descriptor 1 lleva al mismo sitio que el 4.',
    ],
    [
      'open("a")',
      { tipo: 'open', fd: 3, archivo: 'a', como: 'leer' },
      'abre `a` para leerlo. Le toca el descriptor 3, el más pequeño que tenía libre.',
    ],
    [
      'open("a")',
      { tipo: 'open', fd: 3, archivo: 'a', como: 'crear' },
      'abre `a` y el núcleo lo crea vacío. Le toca el descriptor 3, el más pequeño que tenía libre.',
    ],
    [
      'open("a")',
      { tipo: 'open', fd: 3, archivo: 'a', como: 'vaciar' },
      'abre `a` y el núcleo borra lo que tenía. Le toca el descriptor 3, el más pequeño que tenía libre.',
    ],
    ['open("a")', { tipo: 'open-falla', archivo: 'a' }, 'intenta abrir `a`, que no existe.'],
    [
      'execvp("ls")',
      { tipo: 'execvp', programa: 'ls' },
      'llama a `execvp("ls")`. El mismo proceso, con el mismo número y los mismos descriptores, ejecuta ahora `ls`.',
    ],
    [
      'execvp("sl")',
      { tipo: 'execvp-falla', programa: 'sl' },
      'llama a `execvp("sl")` y la llamada falla, porque no hay ningún programa `sl`. Sigue siendo bash.',
    ],
    [
      'wait()',
      { tipo: 'wait', hijo: { pid: 103, nombre: 'ls', fin: { clase: 'codigo', codigo: 0 } } },
      'llama a `wait()` y recoge al 103 (ls), que terminó con el código 0. El zombi desaparece.',
    ],
    [
      'wait()',
      { tipo: 'wait', hijo: { pid: 103, nombre: 'yes', fin: { clase: 'senal', senal: 'SIGPIPE' } } },
      'llama a `wait()` y recoge al 103 (yes), que terminó por la señal `SIGPIPE`. El zombi desaparece.',
    ],
    ['readdir()', { tipo: 'readdir', cuantos: 0 }, 'llama a `readdir()` y encuentra la carpeta vacía.'],
    [
      'readdir()',
      { tipo: 'readdir', cuantos: 1 },
      'llama a `readdir()` y encuentra 1 archivo en la carpeta.',
    ],
    [
      'readdir()',
      { tipo: 'readdir', cuantos: 2 },
      'llama a `readdir()` y encuentra 2 archivos en la carpeta.',
    ],
    ['read(0)', { tipo: 'read', cuantas: 1 }, 'llama a `read(0)` y recibe 1 línea.'],
    ['read(0)', { tipo: 'read', cuantas: 3 }, 'llama a `read(0)` y recibe 3 líneas.'],
    [
      'read(0)',
      { tipo: 'read-fin', de: 'lectura' },
      'llama a `read(0)` y recibe un cero, que quiere decir que no queda nada por leer ni nadie que pueda escribir más.',
    ],
    [
      'read(3)',
      { tipo: 'read-fin', de: 'archivo' },
      'llama a `read(3)` y recibe un cero, que quiere decir que no queda nada por leer.',
    ],
    [
      'write(1)',
      { tipo: 'write', cuantas: 1, quedan: 0, en: 'la terminal' },
      'llama a `write(1)` y escribe 1 línea en la terminal.',
    ],
    [
      'write(1)',
      { tipo: 'write', cuantas: 2, quedan: 3, en: 'la tubería' },
      'llama a `write(1)` y escribe 2 líneas en la tubería. No caben más y se queda con 3 por escribir.',
    ],
    [
      'write(1)',
      { tipo: 'write-rota' },
      'llama a `write(1)`, pero ya no queda nadie que lea de esa tubería. El núcleo le envía `SIGPIPE` y muere.',
    ],
    [
      'exit(0)',
      { tipo: 'exit', codigo: 0 },
      'llama a `exit(0)`. Termina, se cierran sus descriptores y queda como zombi hasta que su padre lo recoja.',
    ],
  ])('`%s`: %o', (escrita, efecto, texto) => {
    expect(narrarSuceso(llamada(escrita, efecto))).toBe(`El 101 (bash) ${texto}`);
  });
});

describe('cómo se cuenta lo que no es una llamada', () => {
  it.each<[Suceso, string]>([
    [
      { tipo: 'bloqueado', pid: 100, nombre: 'bash', espera: { clase: 'hijos' } },
      'El 100 (bash) no puede seguir. Espera a que termine alguno de sus hijos.',
    ],
    [
      { tipo: 'bloqueado', pid: 102, nombre: 'wc', espera: { clase: 'datos', tuberia: 'tuberia-1' } },
      'El 102 (wc) no puede seguir. La tubería está vacía y todavía hay quien puede escribir en ella.',
    ],
    [
      { tipo: 'bloqueado', pid: 101, nombre: 'yes', espera: { clase: 'hueco', tuberia: 'tuberia-1' } },
      'El 101 (yes) no puede seguir. La tubería está llena y tiene que esperar a que alguien lea.',
    ],
    [
      { tipo: 'muerto', pid: 101, nombre: 'ls' },
      'El 101 (ls) recibe `SIGKILL` y muere sin poder hacer nada. Queda como zombi hasta que bash lo recoja.',
    ],
    [
      { tipo: 'ya-ha-terminado', pid: 101, nombre: 'ls' },
      'El 101 (ls) ya ha terminado. Solo queda de él lo que su padre tiene que recoger.',
    ],
    [
      { tipo: 'en-el-indicador', error: null },
      'El 100 (bash) ya ha acabado con esta línea y espera la siguiente.',
    ],
    [
      { tipo: 'en-el-indicador', error: 'No hay ninguna orden escrita.' },
      'El 100 (bash) no tiene nada que ejecutar. No hay ninguna orden escrita.',
    ],
    [
      { tipo: 'es-el-interprete' },
      'En este instrumento, el 100 (bash) no se puede matar, porque es quien recoge a los demás.',
    ],
    [{ tipo: 'no-existe', pid: 7 }, 'No hay ningún proceso 7.'],
  ])('%o', (suceso, texto) => {
    expect(narrarSuceso(suceso)).toBe(texto);
  });
});
