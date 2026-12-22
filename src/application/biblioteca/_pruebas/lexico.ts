/** Las opciones con las que se prueba el renglón: las mismas claves y nombres que en la biblioteca real. */
import { porFaceta } from '../filtro.ts';
import type { Faceta } from '../filtro.ts';
import type { Lexico } from '../renglon.ts';

const OPCIONES: Readonly<Record<Faceta, readonly (readonly [clave: string, etiqueta: string])[]>> = {
  carpeta: [
    ['01', 'Fundamentos de cálculo, representación e ISA'],
    ['10', 'Rust: ownership, borrowing, lifetimes, Pin y unsafe'],
    ['12', 'Concurrencia, paralelismo y modelos de memoria'],
    ['16', 'Patrones de diseño, arquitectura y sistemas distribuidos'],
  ],
  tipo: [
    ['libro', 'Libro'],
    ['articulo', 'Artículo'],
    ['especificacion', 'Norma o manual'],
    ['curso', 'Curso o guía'],
    ['comercial', 'De pago'],
  ],
  nivel: [
    ['introductorio', 'Introductorio'],
    ['intermedio', 'Intermedio'],
    ['avanzado', 'Avanzado'],
    ['consulta', 'De consulta'],
  ],
  acceso: [
    ['obra-abierta', 'Obra abierta'],
    ['documentacion-oficial', 'Documentación oficial'],
    ['borrador-de-norma', 'Borrador de norma'],
    ['propuesta', 'Propuesta al comité'],
    ['copia-autorizada', 'Copia autorizada'],
    ['parcialmente-gratuita', 'Gratuita en parte'],
  ],
  licencia: [
    ['cc-by', 'Creative Commons BY'],
    ['mit', 'MIT'],
    ['apache', 'Apache 2.0'],
    ['mit-apache', 'MIT o Apache 2.0'],
    ['cc-by-sa', 'Creative Commons BY-SA'],
  ],
  tema: [
    ['concurrency-and-memory-models', 'Concurrencia, coherencia vs. consistencia y modelos de memoria'],
    ['full-stack-memory-and-ownership', 'Memoria, almacenamiento y propiedad en toda la pila'],
  ],
  ruta: [
    ['3', 'Memoria, Allocators, GC y Ownership comparado (C, C++, Java, Python, Rust)'],
    ['5', 'Concurrencia, paralelismo y modelos de memoria hardware-software'],
  ],
  capitulo: [
    ['tlb', '¿Cómo es que mi programa no va cinco veces más lento?'],
    ['cerrojos', '¿Qué hace un hilo mientras espera?'],
  ],
};

export const LEXICO: Lexico = {
  opciones: porFaceta((faceta) => OPCIONES[faceta].map(([clave, etiqueta]) => ({ clave, etiqueta }))),
  anios: { desde: 1936, hasta: 2026 },
  numeros: new Map([
    ['tlb', '2·8'],
    ['cerrojos', '6·12'],
  ]),
};
