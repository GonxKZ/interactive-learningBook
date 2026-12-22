import type { FichaDeMesa } from '../../nucleo/motor.ts';

export const ficha: FichaDeMesa = {
  id: 'lab07/cuatro-maneras',
  titulo: 'Cuatro maneras de liberar',
  resumen:
    'El mismo programa en C, C++, Java, Python y Rust, línea a línea: quién se da cuenta de que un objeto ya no hace falta, y cuándo.',
  representa: [
    'En C la memoria se devuelve cuando alguien llama a `free`, una vez por objeto y sin que nadie lo compruebe.',
    'En C++ y en Rust, el destructor se ejecuta en cuanto desaparece el último dueño. C++ destruye los campos al revés de como se declaran y Rust en el mismo orden.',
    'Los contadores de `shared_ptr` y de `Rc`: el de dueños decide cuándo se destruye el objeto, y el de punteros débiles, cuándo se devuelve la memoria de los propios contadores. Si se pidieron juntos, el objeto espera con ellos.',
    'Python lleva un contador en cada objeto y, aparte, busca ciclos cuando se le pide.',
    'Java no cuenta nada: libera lo que no se alcanza, y solo cuando pasa el recolector.',
    '`rustc` revisa el programa entero antes de ejecutarlo y da los mismos códigos de error, en las mismas líneas, que la versión 1.98.1.',
  ],
  omite: [
    'Los punteros solo se asignan línea a línea: no hay ramas, ni bucles, ni excepciones, ni hilos. Con hilos, los contadores tienen que ser atómicos y cuestan bastante más.',
    'Python no tiene bloques: una variable dura hasta que acaba la función. Donde los demás cierran la llave, su programa las borra con `del`.',
    'En Python, usar un objeto también mueve su contador: sube al pasarlo a una función y baja al volver. Aquí solo se cuenta lo que cambia al asignar y al borrar.',
    'Python también busca ciclos por su cuenta cuando crea muchos objetos. Aquí solo lo hace cuando se le llama.',
    'En Java, el recolector puede llevarse el objeto de una variable en cuanto pasa su último uso, aunque el bloque no haya terminado. Aquí la variable lo conserva hasta el final del bloque.',
    'En Java, los archivos olvidados se cierran un poco después de la recolección, en otro hilo. Aquí se cierran a la vez.',
    'Usar memoria ya liberada en C o en C++ para el programa. Sin AddressSanitizer podría seguir como si nada, y eso es lo peligroso.',
    'Lo que ocupan los contadores no se suma a las celdas del objeto.',
    'El balance se hace al acabar `main`. Después, el sistema operativo recupera toda la memoria del proceso.',
  ],
  fuentes: [
    { recurso: '07-paper-2001-stroustrup-exception-safety', lugar: 'p. 3' },
    { recurso: '07-paper-2003-dimov-n1450-shared-weak-ptr', lugar: 'I.C y III.E' },
    { recurso: '09-2004-bacon-cheng-rajan-unified-theory-of-gc', lugar: 'p. 1' },
    { recurso: '09-2026-java-lang-ref-package-javadoc', lugar: 'Reachability' },
    { recurso: '10-2026-rust-std-rc', lugar: 'Descripción del módulo' },
    { recurso: '10-2017-rfc-2094-nll', lugar: 'What is a lifetime?' },
  ],
};
