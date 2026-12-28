/** El camino de un cambio hasta llegar al libro. */
import type { Diagrama } from '../diagrama.ts';

const diagrama: Diagrama = {
  id: 'un-cambio',
  cuenta:
    'El camino de un cambio en siete pasos. Una rama con su propia carpeta, el trabajo y sus pruebas, el Pull Request, la lectura de otra persona, las comprobaciones de GitHub, la fusión en main y, al final, la prueba de las pruebas. Si alguien encuentra un fallo, se vuelve al segundo paso.',
  ancho: 920,
  dibujar: (hoja) => {
    const [rama, trabajo, pedir] = hoja.fila({ x: 40, y: 44, ancho: 840, hueco: 48 }, [
      {
        numero: 1,
        titulo: 'Una rama',
        icono: 'rama',
        texto: 'Con su carpeta aparte. Así trabajan varias personas a la vez sin pisarse.',
        pie: 'git worktree add',
      },
      {
        numero: 2,
        titulo: 'Escribir y probar',
        icono: 'pluma',
        texto: 'La prueba primero: tiene que fallar antes de que la haga pasar el cambio.',
        pie: 'pnpm pruebas',
      },
      {
        numero: 3,
        titulo: 'Pull Request',
        icono: 'caja',
        texto: 'Qué cambia, por qué, y con qué resultados se ha comprobado.',
        pie: 'gh pr create',
      },
    ]);
    const abajo = 44 + 236;
    const [lee, github, fusion] = hoja.fila({ x: 40, y: abajo, ancho: 840, hueco: 48 }, [
      {
        numero: 4,
        titulo: 'Lo lee otra persona',
        icono: 'ojo',
        texto: 'Alguien que no lo ha escrito, y que intenta demostrar que está mal.',
        tono: 'acento',
      },
      {
        numero: 5,
        titulo: 'GitHub lo comprueba',
        icono: 'visto',
        texto:
          'Tipos, pruebas, el libro construido y cada dibujo medido en Chrome, repartido en unas veinte máquinas.',
      },
      {
        numero: 6,
        titulo: 'Entra en `main`',
        icono: 'libro',
        texto: 'Con todos sus commits. Lo que hay ahí se puede publicar siempre.',
        tono: 'tinta',
      },
    ]);
    if (
      rama === undefined ||
      trabajo === undefined ||
      pedir === undefined ||
      lee === undefined ||
      github === undefined ||
      fusion === undefined
    )
      return;
    hoja.flecha([rama, 'derecha'], [trabajo, 'izquierda']);
    hoja.flecha([trabajo, 'derecha'], [pedir, 'izquierda']);
    hoja.flecha([pedir, 'abajo'], [lee, 'arriba', 0.3], { codo: 0.64 });
    hoja.flecha([lee, 'derecha'], [github, 'izquierda']);
    hoja.flecha([github, 'derecha'], [fusion, 'izquierda']);
    hoja.flecha([lee, 'arriba', 0.78], [trabajo, 'abajo', 0.2], {
      texto: 'si encuentra algo',
      rayas: true,
      codo: 0.62,
      lado: 'arriba',
    });
    const y = abajo + fusion.alto;
    hoja.caja(
      { x: 40, y: y + 34, ancho: 840 },
      {
        numero: 7,
        titulo: 'Y se prueban las pruebas',
        icono: 'lupa',
        texto:
          'Se estropea el código a propósito, línea a línea, para ver si alguna prueba se da cuenta. Tienen que notarlo al menos tres de cada cuatro veces en cada archivo.',
        tono: 'fuera',
      },
    );
  },
};
export default diagrama;
