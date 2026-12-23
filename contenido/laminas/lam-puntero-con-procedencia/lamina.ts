import type { Lamina } from '#dominio/anatomia/lamina.ts';
import type { Cita } from '#dominio/compartido/identificadores.ts';

const ptr = (lugar: string): Cita => ({ recurso: '10-2026-rust-std-ptr-provenance', lugar });
const rfc: Cita = { recurso: '10-2023-rfc-3559-rust-has-provenance', lugar: '«Summary»' };

const lamina: Lamina = {
  id: 'lam-puntero-con-procedencia',
  titulo: 'Lo que lleva un puntero y lo que se queda en un número',
  pregunta: '¿Qué se pierde al guardar un puntero como un número, y cómo se recupera?',
  omite: [
    'Cómo se decide a quién se le quita el permiso. De eso tratan los modelos de *aliasing*.',
    'Los punteros anchos, que llevan además una longitud o una tabla de funciones.',
  ],
  fuentes: [ptr('«Provenance» y «Strict Provenance»'), rfc],
  piezas: [
    {
      id: 'nota',
      padre: null,
      nombre: '`nota`',
      categoria: 'ilustracion',
      queEs: 'Una variable de cuatro bytes, con un 7.',
      porQue: 'Es la memoria a la que se quiere llegar.',
    },
    {
      id: 'puntero',
      padre: null,
      nombre: '`&raw const nota`',
      categoria: 'norma',
      queEs: 'Un puntero crudo que ha salido de la variable.',
      porQue: 'Sirve para leerla porque ha salido de ella.',
      cita: rfc,
    },
    {
      id: 'direccion',
      padre: 'puntero',
      nombre: 'La dirección',
      categoria: 'norma',
      queEs: 'Dónde está. Es lo único que ve el procesador.',
      porQue: 'Se puede comparar, sumar y convertir en número.',
      cita: rfc,
    },
    {
      id: 'procedencia',
      padre: 'puntero',
      nombre: 'La procedencia',
      categoria: 'norma',
      queEs: 'A qué memoria deja llegar, y hasta cuándo.',
      porQue: 'Con ella el compilador sabe que por un puntero de otra variable no se cambia esta.',
      sinElla: 'Leer por el puntero es indefinido, aunque la dirección sea la buena.',
      cita: rfc,
    },
    {
      id: 'numero',
      padre: null,
      nombre: 'Un `usize`',
      categoria: 'norma',
      queEs: 'Lo que da `addr()`, la dirección suelta.',
      porQue: 'Va bien para enseñarla o para mirar si está alineada.',
      cita: ptr('«Strict Provenance»'),
    },
    {
      id: 'hecho-con-el-numero',
      padre: null,
      nombre: '`without_provenance(n)`',
      categoria: 'norma',
      queEs: 'Un puntero con esa dirección y sin permiso para llegar a nada.',
      porQue: 'Se usa como marca, para valores que solo se comparan.',
      cita: ptr('«Strict Provenance»'),
    },
    {
      id: 'con-otra-direccion',
      padre: null,
      nombre: '`p.with_addr(n)`',
      categoria: 'norma',
      queEs: 'Un puntero con la dirección `n` y el permiso de `p`.',
      porQue: 'Deja hacer cuentas con el número y volver sin perder nada por el camino.',
      cita: ptr('«Strict Provenance»'),
    },
  ],
  relaciones: [
    { tipo: 'apunta', desde: 'direccion', hacia: 'nota', explicacion: 'Es donde está la variable.' },
    {
      tipo: 'protege',
      desde: 'procedencia',
      hacia: 'nota',
      explicacion: 'Solo deja llegar a sus cuatro bytes.',
    },
    {
      tipo: 'copia',
      desde: 'direccion',
      hacia: 'numero',
      explicacion: '`addr()` se lleva la dirección y nada más.',
    },
    {
      tipo: 'transforma',
      desde: 'numero',
      hacia: 'hecho-con-el-numero',
      explicacion: 'Vuelve a tener forma de puntero, pero un número no dice de dónde salió.',
    },
    {
      tipo: 'alimenta',
      desde: 'numero',
      hacia: 'con-otra-direccion',
      explicacion: 'Pone la dirección.',
    },
    {
      tipo: 'necesita',
      desde: 'con-otra-direccion',
      hacia: 'procedencia',
      explicacion: 'El permiso lo pone el puntero de partida, que por eso hay que conservar.',
    },
  ],
  recorridos: [
    {
      id: 'ida-y-vuelta',
      titulo: 'De puntero a número, y vuelta',
      pasos: [
        { pieza: 'puntero', texto: 'Lleva las dos cosas, aunque en memoria solo se vea una.' },
        { pieza: 'numero', texto: 'Al sacar la dirección se deja atrás el permiso.' },
        {
          pieza: 'hecho-con-el-numero',
          texto: 'Es igual que el primero si se comparan, y no se puede leer por él.',
        },
        { pieza: 'con-otra-direccion', texto: 'Partiendo del puntero original, sí.' },
      ],
    },
  ],
};

export default lamina;
