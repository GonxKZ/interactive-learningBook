/** Las figuras de los dos simuladores de las llamadas remotas. Quien las pone les da la tinta y el tamaño. */

/** Una butaca de cine vista de frente: el respaldo, donde cabe su número, el asiento y los brazos. */
export const Butaca = () => (
  <svg viewBox="0 0 28 27" aria-hidden="true" focusable="false">
    <path d="M6 17V5q0-3.5 3.5-3.5h9Q22 1.5 22 5v12z" />
    <path d="M6 17h16v6H6zM7.5 23v2.5M20.5 23v2.5" />
    <path d="M2.5 13q0-2 1.75-2T6 13v10H4.5q-2 0-2-2zM25.5 13q0-2-1.75-2T22 13v10h1.5q2 0 2-2z" />
  </svg>
);

/** Alguien de medio cuerpo. En el pecho también cabe un número. */
export const Persona = () => (
  <svg viewBox="0 0 28 27" aria-hidden="true" focusable="false">
    <path d="M14 1.25a5 5 0 1 1 0 10 5 5 0 0 1 0-10z" />
    <path d="M2.5 25.75V22q0-9 8-9h7q8 0 8 9v3.75z" />
  </svg>
);
