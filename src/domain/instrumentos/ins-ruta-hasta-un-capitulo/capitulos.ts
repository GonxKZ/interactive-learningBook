/**
 * Los capítulos del volumen 3 y los que hay que leer antes, en el orden del libro. Es un trozo del plan, y una
 * prueba comprueba que dicen lo mismo.
 */
export interface Capitulo {
  readonly id: string;
  readonly volumen: number;
  readonly titulo: string;
  /** Los que el plan recomienda leer justo antes. */
  readonly antes: readonly string[];
}

export const CAPITULOS: readonly Capitulo[] = [
  { id: 'que-es-calcular', volumen: 1, titulo: 'Qué es calcular', antes: [] },
  { id: 'leer-un-programa', volumen: 1, titulo: 'Leer un programa en C', antes: ['que-es-calcular'] },
  {
    id: 'coste-y-complejidad',
    volumen: 1,
    titulo: 'Cuánto cuesta calcular',
    antes: ['que-es-calcular', 'leer-un-programa'],
  },
  { id: 'enteros', volumen: 1, titulo: 'Cómo se guarda un entero', antes: ['coste-y-complejidad'] },
  { id: 'transistores-y-puertas', volumen: 1, titulo: 'Del interruptor a la puerta', antes: ['enteros'] },
  {
    id: 'sumar-con-puertas',
    volumen: 1,
    titulo: 'De la puerta a la suma',
    antes: ['transistores-y-puertas', 'enteros'],
  },
  {
    id: 'circuitos-con-memoria',
    volumen: 1,
    titulo: 'Circuitos que recuerdan',
    antes: ['sumar-con-puertas'],
  },
  {
    id: 'programa-almacenado',
    volumen: 1,
    titulo: 'La máquina que guarda sus propias instrucciones',
    antes: ['circuitos-con-memoria'],
  },
  {
    id: 'isa-y-microarquitectura',
    volumen: 1,
    titulo: 'El contrato entre software y hardware',
    antes: ['programa-almacenado'],
  },
  { id: 'leer-ensamblador', volumen: 1, titulo: 'Leer ensamblador', antes: ['isa-y-microarquitectura'] },
  { id: 'llamadas-y-pila', volumen: 1, titulo: 'Llamar y volver', antes: ['leer-ensamblador'] },
  {
    id: 'antes-de-los-lenguajes',
    volumen: 3,
    titulo: 'Programar sin lenguaje',
    antes: ['programa-almacenado', 'isa-y-microarquitectura'],
  },
  { id: 'lisp', volumen: 3, titulo: 'Funciones y símbolos', antes: ['antes-de-los-lenguajes'] },
  {
    id: 'algol-y-bloques',
    volumen: 3,
    titulo: 'Bloques y gramáticas',
    antes: ['antes-de-los-lenguajes', 'llamadas-y-pila'],
  },
  { id: 'de-cpl-a-c', volumen: 3, titulo: 'De CPL a C', antes: ['antes-de-los-lenguajes', 'enteros'] },
  { id: 'objetos-y-abstraccion', volumen: 3, titulo: 'Objetos y abstracción', antes: ['algol-y-bloques'] },
  { id: 'inferencia-de-tipos', volumen: 3, titulo: 'Tipos que se deducen', antes: ['lisp'] },
  {
    id: 'mapa-de-lenguajes',
    volumen: 3,
    titulo: 'El mapa entero',
    antes: ['de-cpl-a-c', 'objetos-y-abstraccion'],
  },
  {
    id: 'criterios-de-diseno-de-lenguajes',
    volumen: 3,
    titulo: 'Cómo se juzga un lenguaje',
    antes: ['mapa-de-lenguajes'],
  },
  { id: 'compiladores-que-se-compilan', volumen: 3, titulo: 'El huevo y la gallina', antes: ['de-cpl-a-c'] },
  {
    id: 'lenguaje-e-implementacion',
    volumen: 3,
    titulo: 'Un lenguaje no es su implementación',
    antes: ['mapa-de-lenguajes'],
  },
  {
    id: 'gramaticas',
    volumen: 3,
    titulo: 'Leer cualquier gramática',
    antes: ['algol-y-bloques', 'lenguaje-e-implementacion'],
  },
  { id: 'analisis-sintactico', volumen: 3, titulo: 'Del texto al árbol', antes: ['gramaticas'] },
  { id: 'analisis-ascendente', volumen: 3, titulo: 'De abajo arriba', antes: ['analisis-sintactico'] },
  {
    id: 'analisis-semantico',
    volumen: 3,
    titulo: 'Del árbol al significado',
    antes: ['analisis-sintactico'],
  },
  {
    id: 'semantica-formal',
    volumen: 3,
    titulo: 'Decir exactamente qué hace un programa',
    antes: ['analisis-semantico'],
  },
  { id: 'interprete', volumen: 3, titulo: 'Un intérprete que recorre el árbol', antes: ['semantica-formal'] },
  { id: 'maquina-virtual', volumen: 3, titulo: 'Una máquina virtual', antes: ['interprete'] },
  { id: 'bajar-a-llvm', volumen: 3, titulo: 'Bajar hasta LLVM', antes: ['maquina-virtual'] },
  { id: 'compilar-un-programa-en-c', volumen: 3, titulo: 'Qué pasa al escribir cc', antes: ['bajar-a-llvm'] },
  {
    id: 'representacion-intermedia',
    volumen: 3,
    titulo: 'La representación intermedia',
    antes: ['bajar-a-llvm'],
  },
  {
    id: 'analisis-de-flujo-de-datos',
    volumen: 3,
    titulo: 'Saber sin ejecutar',
    antes: ['representacion-intermedia'],
  },
  {
    id: 'optimizacion',
    volumen: 3,
    titulo: 'Optimizar sin cambiar el significado',
    antes: ['analisis-de-flujo-de-datos'],
  },
  {
    id: 'comportamiento-indefinido',
    volumen: 3,
    titulo: 'Comportamiento indefinido',
    antes: ['optimizacion'],
  },
  {
    id: 'generar-codigo',
    volumen: 3,
    titulo: 'Elegir instrucciones y registros',
    antes: ['analisis-de-flujo-de-datos'],
  },
  {
    id: 'unidades-de-traduccion',
    volumen: 3,
    titulo: 'Unidades de traducción',
    antes: ['compilar-un-programa-en-c'],
  },
  { id: 'archivos-objeto', volumen: 3, titulo: 'Archivos objeto', antes: ['unidades-de-traduccion'] },
  { id: 'enlazador', volumen: 3, titulo: 'Enlazar', antes: ['archivos-objeto'] },
  { id: 'abi-y-ffi', volumen: 3, titulo: 'API, ABI y hablar entre lenguajes', antes: ['enlazador'] },
  { id: 'investigar-una-duda', volumen: 3, titulo: 'Investigar una duda', antes: ['enlazador'] },
  {
    id: 'pruebas-que-buscan',
    volumen: 3,
    titulo: 'Pruebas que encuentran lo que no imaginas',
    antes: ['investigar-una-duda'],
  },
  { id: 'rutas-y-especialidades', volumen: 3, titulo: 'Hacia dónde seguir', antes: [] },
];
