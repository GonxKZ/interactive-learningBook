import { registrar } from '#dominio/laboratorios/nucleo/motor.ts';
import type { FichaDeMesa, Mesa } from '#dominio/laboratorios/nucleo/motor.ts';
import { escenas } from './escenas.ts';
import { motor } from './motor.ts';
import type { Accion, Configuracion, Estado, Suceso } from './motor.ts';

const ficha: FichaDeMesa = {
  id: 'ins-arbol-de-tablas',
  titulo: 'Cuántas tablas hacen falta',
  resumen:
    'Un programa usa páginas en unas direcciones u otras, y el árbol de tablas crece solo por las ramas que llevan a alguna. Se ve cuánta memoria cuesta apuntar dónde está cada una.',
  representa: [
    'Las cuatro tablas de un x86-64 con direcciones de 48 bits, con 512 líneas cada una, y qué línea de cada una lleva a cada página.',
    'Cuántas tablas necesita un conjunto de páginas. Da el mismo número que Linux en dos mil repartos al azar.',
    'Que una tabla se libera cuando se queda sin ninguna línea ocupada.',
  ],
  omite: [
    'Las páginas de 2 MiB y de 1 GiB, con las que se lee una tabla o dos menos.',
    'Las direcciones de 57 bits. Con ellas hay una tabla más por proceso, y el resto de la cuenta no cambia.',
    'La mitad del espacio que usa el sistema operativo, con sus propias tablas.',
    'En qué marco está cada tabla. Para contarlas no hace falta.',
    'Que Linux no da a un programa corriente ni la primera página ni la última de su mitad. Aquí se pueden poner, porque para contar tablas da igual.',
    'Que Linux no siempre libera una tabla en cuanto se vacía. Lo hace al quitar una zona del espacio y, desde hace poco, en algún caso más.',
  ],
  fuentes: [
    { recurso: 'intel-2026-sdm-vol3a', lugar: '§5.5.4' },
    { recurso: '03-libro-2023-ostep-20-vm-smalltables', lugar: '§20.3' },
    { recurso: '03-especificacion-2025-linux-page-tables', lugar: '«Page Tables»' },
  ],
};

export const mesaDelArbol: Mesa<Configuracion, Estado, Accion, Suceso> = {
  ficha,
  motor,
  escenarios: escenas,
};

export default registrar(mesaDelArbol);
