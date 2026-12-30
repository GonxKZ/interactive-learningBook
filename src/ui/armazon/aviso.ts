/** El papel suelto que dice que el navegador no deja guardar nada. Sale al contestar algo, una vez por visita. */
const CLAVE = 'estratos:avisado';
const DICE =
  'Tu navegador no deja guardar nada. Lo que contestes se perderá al cambiar de capítulo o al cerrarlo.';

/** Cierto la primera vez. Si tampoco deja apuntar esto, lo es una vez en cada capítulo. */
let dicho = false;
function esLaPrimera(): boolean {
  if (dicho) return false;
  dicho = true;
  try {
    if (sessionStorage.getItem(CLAVE) !== null) return false;
    sessionStorage.setItem(CLAVE, '');
  } catch {
    // Tampoco deja: se dirá otra vez en el capítulo siguiente.
  }
  return true;
}

export function avisarDeQueNoSeGuarda(): void {
  if (!esLaPrimera()) return;
  const papel = document.createElement('div');
  papel.className = 'no-se-guarda';
  papel.setAttribute('role', 'alert');
  const texto = document.createElement('p');
  texto.textContent = DICE;
  const boton = document.createElement('button');
  boton.type = 'button';
  boton.textContent = 'Entendido';
  boton.addEventListener('click', () => {
    papel.remove();
  });
  papel.append(texto, boton);
  document.body.append(papel);
}
