/** El camino entero: de las obras en las que se apoya el libro a la página que alguien lee. */
import type { Diagrama } from '../diagrama.ts';

const diagrama: Diagrama = {
  id: 'de-principio-a-fin',
  cuenta:
    'El camino del libro, en siete pasos. Uno, la biblioteca, que no se publica. Dos, las fichas de sus obras. Tres, el plan. Con eso se escriben los textos, las láminas, los programas y los simuladores. Cuatro, los programas se ejecutan. Cinco, todo se comprueba. Seis, se construye. Siete, se lee en el navegador.',
  ancho: 920,
  dibujar: (hoja) => {
    const biblioteca = hoja.caja(
      { x: 40, y: 36, ancho: 268, alto: 138 },
      {
        ...{ titulo: 'La biblioteca', icono: 'estante', tono: 'fuera', numero: 1 },
        texto:
          '1840 obras: artículos, normas, manuales y cursos. Está en el ordenador de quien escribe y nunca se publica.',
      },
    );
    const fichas = hoja.caja(
      { x: 384, y: 36, ancho: 240, alto: 138 },
      {
        ...{ titulo: 'Las fichas', icono: 'lista', numero: 2 },
        texto: 'De cada obra, su título, su autoría, su licencia y dónde se consigue.',
        pie: 'datos/instantanea/',
      },
    );
    const plan = hoja.caja(
      { x: 652, y: 36, ancho: 228, alto: 138 },
      {
        ...{ titulo: 'El plan', icono: 'rama', numero: 3 },
        texto: '292 capítulos en orden, y lo que cada uno promete explicar.',
        pie: 'contenido/plan/',
      },
    );
    hoja.flecha([biblioteca, 'derecha'], [fichas, 'izquierda'], { texto: 'solo\nse lee' });

    const escrito = hoja.marco({ x: 40, y: 224, ancho: 840, alto: 202 }, 'Lo que se escribe');
    const [, , programas] = hoja.fila({ x: 56, y: 262, ancho: 808, hueco: 14 }, [
      {
        titulo: 'Los textos',
        icono: 'pluma',
        texto: 'La explicación, con sus citas, sus ejercicios y sus apuestas.',
        pie: 'contenido/v1…v8/',
      },
      {
        titulo: 'Las láminas',
        icono: 'cubo',
        texto: 'Cada dibujo, hecho de piezas con nombre que se pueden abrir.',
        pie: 'contenido/laminas/',
      },
      {
        titulo: 'Los programas',
        icono: 'terminal',
        texto: 'Cortos, y cada uno con lo que se espera que haga.',
        pie: 'ejemplos/ rayosx/',
      },
      {
        titulo: 'Los simuladores',
        icono: 'chip',
        texto: 'Una máquina en miniatura que se para y retrocede.',
        pie: 'src/domain/',
      },
    ]);
    if (programas === undefined) return;
    const enElMarco = (x: number): number => (x - escrito.x) / escrito.ancho;
    hoja.flecha([fichas, 'abajo'], [escrito, 'arriba', enElMarco(fichas.x + fichas.ancho / 2)], {
      texto: 'se cita',
    });
    hoja.flecha([plan, 'abajo'], [escrito, 'arriba', enElMarco(plan.x + plan.ancho / 2)], {
      texto: 'se cumple',
    });

    const ejecuta = hoja.caja(
      { x: 40, y: 484, ancho: 372, alto: 124 },
      {
        ...{ titulo: 'Se ejecuta', icono: 'terminal', numero: 4 },
        texto: 'Cada programa, aislado y sin red. Lo que escribe se guarda a su lado.',
        pie: 'pnpm ejemplos',
      },
    );
    const comprueba = hoja.caja(
      { x: 508, y: 484, ancho: 372, alto: 124 },
      {
        ...{ titulo: 'Se comprueba', icono: 'lupa', numero: 5 },
        texto:
          'Que nada se use antes de explicarlo, que cada cita exista y que no falte nada de lo prometido.',
        pie: 'pnpm contenido:comprobar',
      },
    );
    hoja.flecha([escrito, 'abajo', enElMarco(226)], [ejecuta, 'arriba'], { texto: 'los programas' });
    hoja.flecha([escrito, 'abajo', enElMarco(694)], [comprueba, 'arriba'], { texto: 'todo' });
    hoja.flecha([ejecuta, 'derecha'], [comprueba, 'izquierda'], { texto: 'lo que\npasó' });

    const construye = hoja.caja(
      { x: 40, y: 670, ancho: 372, alto: 138 },
      {
        ...{ titulo: 'Se construye', icono: 'tuerca', numero: 6 },
        texto:
          'Cada capítulo sale ya compuesto, con sus fórmulas, su código y sus dibujos. Si algo está mal, se detiene y dice dónde.',
        pie: 'pnpm build',
      },
    );
    const lee = hoja.caja(
      { x: 508, y: 670, ancho: 372, alto: 138 },
      {
        ...{ titulo: 'Se lee', icono: 'libro', numero: 7, tono: 'tinta' },
        texto: 'Páginas que se pasan, dibujos que salen del papel y programas que avanzan línea a línea.',
        pie: 'pnpm servir',
      },
    );
    hoja.flecha([comprueba, 'abajo'], [construye, 'arriba']);
    hoja.flecha([construye, 'derecha'], [lee, 'izquierda']);
  },
};
export default diagrama;
