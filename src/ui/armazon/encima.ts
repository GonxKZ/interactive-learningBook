/**
 * Con un diálogo modal abierto, el libro de debajo no atiende el teclado: las teclas llegan a `document`
 * aunque el foco esté en un botón del diálogo, y pasarían las hojas que no se ven.
 */
export const hayDialogoEncima = (): boolean => document.querySelector('dialog:modal') !== null;
