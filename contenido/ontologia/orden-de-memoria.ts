import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'orden-de-memoria',
  nombre: 'orden de memoria',
  ingles: 'memory ordering',
  variantes: ['órdenes de memoria', 'memory order', 'memory_order'],
  necesidad:
    'Una operación atómica protege su variable. Falta decir qué pasa con todas las demás que se han tocado antes o se van a tocar después.',
  definicion:
    'Lo que se le pide a una [[operacion-atomica|operación atómica]] sobre los accesos que tiene alrededor. En C++ son cinco, y en Rust también, desde `relaxed`, que no pide nada, hasta `seq_cst`.',
  frontera:
    'No dice cuándo llega el valor a otro hilo ni lo hace llegar antes. Tampoco vuelve atómica la variable, que ya lo es con cualquiera de los cinco.',
  falsosAmigos: [
    {
      palabra: 'orden',
      idioma: 'es',
      aclaracion: 'No es una instrucción que se le da al procesador. Se trata de qué va delante de qué.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'ocurre-antes',
      vinculo: 'presupone',
      explicacion: 'Es lo que se consigue o no según cuál se ponga.',
    },
    { termino: 'relaxed', vinculo: 'se-distingue-de', explicacion: 'Es el menor de los cinco.' },
  ],
  citas: [
    { recurso: '07-spec-2026-wg21-cpp26-n5050', lugar: '§32.5.4, párr. 1' },
    { recurso: '10-2023-bos-memory-ordering', lugar: '«Reordering and Optimizations»' },
  ],
});
