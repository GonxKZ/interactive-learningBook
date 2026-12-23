/**
 * El mismo cálculo escrito en siete lenguajes, con lo que cada uno hace sin que nadie lo escriba.
 *
 * Los textos son los de `ejemplos/leer-otros-lenguajes/particula/`, letra a letra: lo vigila
 * `pruebas/leer-otros-lenguajes/`. Los lugares se señalan con trozos del propio texto, para que añadir una
 * línea no descoloque nada.
 */

export const LENGUAJES = ['c', 'cpp', 'java', 'python', 'rust', 'typescript', 'bash'] as const;
export type Lenguaje = (typeof LENGUAJES)[number];

/** Lo que hacen los siete, en el orden en que lo hacen. */
export const OPERACIONES = [
  'arrancar',
  'crear',
  'preguntar',
  'llamar',
  'sumar',
  'volver',
  'imprimir',
  'terminar',
] as const;
export type Operacion = (typeof OPERACIONES)[number];

/** Un trozo del texto que aparece una sola vez. Con `marca`, solo la última aparición de esta dentro de él. */
export interface Lugar {
  readonly en: string;
  readonly marca?: string;
}

/** Un lugar del texto y lo que habría que poner en él para escribir lo callado. */
export interface Cambio {
  readonly donde: Lugar;
  readonly por: string;
}

/** Algo que ocurre al ejecutar el programa sin que haya un signo que lo diga. */
export interface Callada {
  readonly id: string;
  readonly nombre: string;
  readonly operacion: Operacion;
  readonly queHace: string;
  /** Con qué se puede ver que ocurre. */
  readonly seComprueba: string;
  /** Vacío si el lenguaje no deja escribirlo. */
  readonly escrita: readonly Cambio[];
}

export interface Programa {
  readonly nombre: string;
  readonly archivo: string;
  readonly texto: string;
  readonly donde: Readonly<Record<Operacion, readonly Lugar[]>>;
  readonly calladas: readonly Callada[];
}

const MISMA_SALIDA = 'Escrito así, el programa compila y escribe las mismas tres líneas.';

export const PROGRAMAS: Readonly<Record<Lenguaje, Programa>> = {
  c: {
    nombre: 'C',
    archivo: 'particula.c',
    texto: `#include <stdio.h>

struct particula {
    int x; // posición
    int v; // velocidad
};

void mover(struct particula *p) {
    p->x = p->x + p->v;
}

int main(void) {
    struct particula p = {0, 3};
    for (int paso = 1; paso <= 3; paso++) {
        mover(&p);
        printf("paso %d: x = %d\\n", paso, p.x);
    }
    return 0;
}
`,
    donde: {
      arrancar: [{ en: 'int main(void) {' }],
      crear: [{ en: 'struct particula p = {0, 3};' }],
      preguntar: [{ en: 'paso <= 3' }],
      llamar: [{ en: 'mover(&p);' }],
      sumar: [{ en: 'p->x = p->x + p->v;' }],
      volver: [{ en: 'mover(&p);' }],
      imprimir: [{ en: 'printf("paso %d: x = %d\\n", paso, p.x);' }],
      terminar: [{ en: 'return 0;' }],
    },
    calladas: [],
  },
  cpp: {
    nombre: 'C++',
    archivo: 'particula.cpp',
    texto: `#include <print>

struct Particula {
    int x;
    int v;

    void mover() {
        x = x + v;
    }
};

int main() {
    Particula p{0, 3};
    for (int paso = 1; paso <= 3; paso++) {
        p.mover();
        std::println("paso {}: x = {}", paso, p.x);
    }
}
`,
    donde: {
      arrancar: [{ en: 'int main() {' }],
      crear: [{ en: 'Particula p{0, 3};' }],
      preguntar: [{ en: 'paso <= 3' }],
      llamar: [{ en: 'p.mover();' }],
      sumar: [{ en: 'x = x + v;' }],
      volver: [{ en: 'p.mover();' }],
      imprimir: [{ en: 'std::println("paso {}: x = {}", paso, p.x);' }],
      terminar: [{ en: 'p.x);\n    }\n}', marca: '}' }],
    },
    calladas: [
      {
        id: 'el-objeto',
        nombre: 'El objeto que llega a `mover`',
        operacion: 'llamar',
        queHace:
          'La dirección de `p` llega a `mover` como un argumento más, aunque los paréntesis estén vacíos.',
        seComprueba: 'Dentro de `mover` esa dirección se llama `this` y se puede usar.',
        escrita: [],
      },
      {
        id: 'this-delante',
        nombre: 'El `this` de cada campo',
        operacion: 'sumar',
        queHace:
          '`x` y `v` a secas se leen como `this->x` y `this->v`, los campos del objeto que ha llegado.',
        seComprueba: MISMA_SALIDA,
        escrita: [{ donde: { en: 'x = x + v;' }, por: 'this->x = this->x + this->v;' }],
      },
      {
        id: 'devolver-cero',
        nombre: 'El código de salida',
        operacion: 'terminar',
        queHace: 'Al llegar a la última llave de `main`, el programa devuelve 0.',
        seComprueba: 'La orden `echo $?` escribe 0 después de ejecutarlo.',
        escrita: [{ donde: { en: 'p.x);\n    }\n}', marca: '}' }, por: '    return 0;\n}' }],
      },
    ],
  },
  java: {
    nombre: 'Java',
    archivo: 'Principal.java',
    texto: `class Particula {
    int x;
    int v;

    Particula(int x, int v) {
        this.x = x;
        this.v = v;
    }

    void mover() {
        x = x + v;
    }
}

public class Principal {
    public static void main(String[] args) {
        Particula p = new Particula(0, 3);
        for (int paso = 1; paso <= 3; paso++) {
            p.mover();
            System.out.println("paso " + paso + ": x = " + p.x);
        }
    }
}
`,
    donde: {
      arrancar: [{ en: 'public static void main(String[] args) {' }],
      crear: [{ en: 'Particula p = new Particula(0, 3);' }],
      preguntar: [{ en: 'paso <= 3' }],
      llamar: [{ en: 'p.mover();' }],
      sumar: [{ en: 'x = x + v;' }],
      volver: [{ en: 'p.mover();' }],
      imprimir: [{ en: 'System.out.println("paso " + paso + ": x = " + p.x);' }],
      terminar: [{ en: 'p.x);\n        }\n    }', marca: '}' }],
    },
    calladas: [
      {
        id: 'el-constructor-de-object',
        nombre: 'El constructor de `Object`',
        operacion: 'crear',
        queHace:
          'Antes de la primera línea del constructor se ejecuta el de `Object`, la clase de la que parten todas las demás.',
        seComprueba: '`javap -c Particula` enseña la llamada, un `invokespecial` a `Object."<init>"`.',
        escrita: [{ donde: { en: 'this.x = x;' }, por: 'super();\n        this.x = x;' }],
      },
      {
        id: 'el-objeto',
        nombre: 'El objeto que llega a `mover`',
        operacion: 'llamar',
        queHace: 'Una referencia a la partícula llega a `mover`, aunque los paréntesis estén vacíos.',
        seComprueba: '`javap -c Principal` enseña que se prepara con `aload_1` justo antes de la llamada.',
        escrita: [],
      },
      {
        id: 'this-delante',
        nombre: 'El `this` de cada campo',
        operacion: 'sumar',
        queHace: '`x` y `v` a secas se leen como `this.x` y `this.v`.',
        seComprueba: MISMA_SALIDA,
        escrita: [{ donde: { en: 'x = x + v;' }, por: 'this.x = this.x + this.v;' }],
      },
      {
        id: 'convertir-los-numeros',
        nombre: 'De número a texto',
        operacion: 'imprimir',
        queHace: 'El signo `+` convierte cada número en un texto antes de unirlo con los demás.',
        seComprueba: MISMA_SALIDA,
        escrita: [
          { donde: { en: '" + paso + "', marca: 'paso' }, por: 'String.valueOf(paso)' },
          { donde: { en: '" + p.x)', marca: 'p.x' }, por: 'String.valueOf(p.x)' },
        ],
      },
    ],
  },
  python: {
    nombre: 'Python',
    archivo: 'particula.py',
    texto: `class Particula:
    def __init__(self, x, v):
        self.x = x
        self.v = v

    def mover(self):
        self.x = self.x + self.v


p = Particula(0, 3)
for paso in range(1, 4):
    p.mover()
    print(f"paso {paso}: x = {p.x}")
`,
    donde: {
      arrancar: [{ en: 'class Particula:' }],
      crear: [{ en: 'p = Particula(0, 3)' }],
      preguntar: [{ en: 'for paso in range(1, 4):' }],
      llamar: [{ en: 'p.mover()' }],
      sumar: [{ en: 'self.x = self.x + self.v' }],
      volver: [{ en: 'p.mover()' }],
      imprimir: [{ en: 'print(f"paso {paso}: x = {p.x}")' }],
      terminar: [{ en: 'print(f"paso {paso}: x = {p.x}")' }],
    },
    calladas: [
      {
        id: 'el-objeto-recien-creado',
        nombre: 'El objeto que recibe `__init__`',
        operacion: 'crear',
        queHace: 'Python crea un objeto sin campos y lo pasa a `__init__` como primer argumento, `self`.',
        seComprueba: 'La llamada lleva dos argumentos y `__init__` declara tres parámetros.',
        escrita: [],
      },
      {
        id: 'el-objeto',
        nombre: 'El objeto que llega a `mover`',
        operacion: 'llamar',
        queHace: 'La partícula que va delante del punto llega a `mover` como primer argumento.',
        seComprueba: 'Escrito así, el programa escribe las mismas tres líneas.',
        escrita: [{ donde: { en: 'p.mover()' }, por: 'Particula.mover(p)' }],
      },
    ],
  },
  rust: {
    nombre: 'Rust',
    archivo: 'particula.rs',
    texto: `struct Particula {
    x: i32,
    v: i32,
}

impl Particula {
    fn mover(&mut self) {
        self.x = self.x + self.v;
    }
}

fn informar(paso: i32, p: &Particula) {
    println!("paso {}: x = {}", paso, p.x);
}

fn main() {
    let mut p = Particula { x: 0, v: 3 };
    for paso in 1..=3 {
        p.mover();
        informar(paso, &p);
    }
}
`,
    donde: {
      arrancar: [{ en: 'fn main() {' }],
      crear: [{ en: 'let mut p = Particula { x: 0, v: 3 };' }],
      preguntar: [{ en: 'for paso in 1..=3 {' }],
      llamar: [{ en: 'p.mover();' }],
      sumar: [{ en: 'self.x = self.x + self.v;' }],
      volver: [{ en: 'p.mover();' }],
      imprimir: [{ en: 'informar(paso, &p);' }, { en: 'println!("paso {}: x = {}", paso, p.x);' }],
      terminar: [{ en: '&p);\n    }\n}', marca: '}' }],
    },
    calladas: [
      {
        id: 'el-tipo-de-p',
        nombre: 'El tipo de `p`',
        operacion: 'crear',
        queHace: 'El compilador deduce de qué tipo es `p` por lo que hay a la derecha del `=`.',
        seComprueba: MISMA_SALIDA,
        escrita: [{ donde: { en: 'let mut p =', marca: 'p' }, por: 'p: Particula' }],
      },
      {
        id: 'el-prestamo',
        nombre: 'El préstamo',
        operacion: 'llamar',
        queHace: 'La partícula llega a `mover`, y llega prestada para cambiarla.',
        seComprueba: MISMA_SALIDA,
        escrita: [{ donde: { en: 'p.mover()' }, por: 'Particula::mover(&mut p)' }],
      },
    ],
  },
  typescript: {
    nombre: 'TypeScript',
    archivo: 'particula.ts',
    texto: `class Particula {
  x: number;
  v: number;

  constructor(x: number, v: number) {
    this.x = x;
    this.v = v;
  }

  mover(): void {
    this.x = this.x + this.v;
  }
}

const informar = (paso: number, p: Particula): void => {
  console.log(\`paso \${paso}: x = \${p.x}\`);
};

const p = new Particula(0, 3);
for (let paso = 1; paso <= 3; paso++) {
  p.mover();
  informar(paso, p);
}
`,
    donde: {
      arrancar: [{ en: 'class Particula {' }],
      crear: [{ en: 'const p = new Particula(0, 3);' }],
      preguntar: [{ en: 'paso <= 3' }],
      llamar: [{ en: 'p.mover();' }],
      sumar: [{ en: 'this.x = this.x + this.v;' }],
      volver: [{ en: 'p.mover();' }],
      imprimir: [{ en: 'informar(paso, p);' }, { en: 'console.log(`paso ${paso}: x = ${p.x}`);' }],
      terminar: [{ en: 'informar(paso, p);\n}', marca: '}' }],
    },
    calladas: [
      {
        id: 'borrar-los-tipos',
        nombre: 'Los tipos que se borran',
        operacion: 'arrancar',
        queHace: 'Node cambia los tipos por espacios. Lo que ejecuta ya no los tiene.',
        seComprueba: '`stripTypeScriptTypes`, una función del propio Node, enseña el texto que queda.',
        escrita: [],
      },
      {
        id: 'el-objeto',
        nombre: 'El objeto que llega a `mover`',
        operacion: 'llamar',
        queHace: 'La partícula que va delante del punto llega a `mover`, y dentro se llama `this`.',
        seComprueba: 'Sin `this.` delante de `x`, `tsc` dice que no hay ninguna `x`.',
        escrita: [],
      },
    ],
  },
  bash: {
    nombre: 'Bash',
    archivo: 'particula.sh',
    texto: `#!/usr/bin/env bash

mover() {
  local x=$1
  local v=$2
  echo $(( x + v ))
}

x=0
v=3
for paso in 1 2 3; do
  x=$(mover "$x" "$v")
  echo "paso $paso: x = $x"
done
`,
    donde: {
      arrancar: [{ en: 'mover() {' }],
      crear: [{ en: 'x=0\nv=3' }],
      preguntar: [{ en: 'for paso in 1 2 3; do' }],
      llamar: [{ en: 'x=$(mover "$x" "$v")' }],
      sumar: [{ en: 'echo $(( x + v ))' }],
      volver: [{ en: 'x=$(mover "$x" "$v")' }],
      imprimir: [{ en: 'echo "paso $paso: x = $x"' }],
      terminar: [{ en: 'done' }],
    },
    calladas: [
      {
        id: 'el-proceso-hijo',
        nombre: 'El proceso hijo',
        operacion: 'llamar',
        queHace: 'Bash crea otro proceso, y es ese proceso el que ejecuta `mover`.',
        seComprueba: '`strace -f` cuenta tres llamadas a `clone`, una por vuelta.',
        escrita: [],
      },
      {
        id: 'del-texto-al-numero',
        nombre: 'De texto a número',
        operacion: 'sumar',
        queHace:
          '`x` y `v` son textos. Se leen como números para sumarlos y el resultado vuelve a ser un texto.',
        seComprueba:
          'Con `x=hola`, la suma da 3, porque Bash busca una variable `hola`, no la encuentra y toma 0.',
        escrita: [],
      },
      {
        id: 'esperar-y-recoger',
        nombre: 'La espera del padre',
        operacion: 'volver',
        queHace:
          'Bash espera a que el hijo acabe, lee lo que ha escrito y le quita el salto de línea del final.',
        seComprueba: '`strace -f` enseña el `wait4` con el que espera.',
        escrita: [],
      },
    ],
  },
};
