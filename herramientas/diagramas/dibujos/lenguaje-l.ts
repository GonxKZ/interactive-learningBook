/** Por dónde pasa un programa de L, y las cuatro maneras de ejecutarlo. */
import type { Diagrama } from '../diagrama.ts';

const diagrama: Diagrama = {
  id: 'lenguaje-l',
  cuenta:
    'El camino de un programa de L. El texto se parte en fichas, las fichas forman un árbol, se averigua a qué se refiere cada nombre y qué tipo tiene cada trozo. Si no hay errores, se puede ejecutar de cuatro maneras: recorriendo el árbol, en una máquina de pila, traducido a LLVM o llevado a x86-64. Las cuatro dan lo mismo.',
  ancho: 920,
  dibujar: (hoja) => {
    const etapas = hoja.fila({ x: 40, y: 40, ancho: 840, hueco: 30 }, [
      { titulo: 'Texto', icono: 'pluma', texto: '`n * 2` es solo una lista de letras.' },
      { titulo: 'Fichas', icono: 'lista', texto: 'Un nombre, un signo y un número.' },
      { titulo: 'Árbol', icono: 'rama', texto: 'Qué se hace antes y con qué.' },
      { titulo: 'Nombres', icono: 'lupa', texto: 'Qué `n` es esa, de todas las que hay.' },
      { titulo: 'Tipos', icono: 'visto', texto: 'Si tiene sentido multiplicarlos.' },
    ]);
    etapas.slice(1).forEach((etapa, i) => {
      const antes = etapas[i];
      if (antes !== undefined) hoja.flecha([antes, 'derecha'], [etapa, 'izquierda']);
    });
    const [primera] = etapas;
    if (primera === undefined) return;
    const y = primera.y + primera.alto;
    const bien = hoja.caja(
      { x: 40, y: y + 58, ancho: 840 },
      {
        titulo: 'Un programa sin errores',
        icono: 'visto',
        texto:
          'Si los tiene, no llega hasta aquí: salen todos de una vez, con su línea y con lo que se puede escribir en su lugar.',
        tono: 'tinta',
      },
    );
    const ultima = etapas.at(-1);
    if (ultima !== undefined)
      hoja.flecha([ultima, 'abajo'], [bien, 'arriba', (ultima.x + ultima.ancho / 2 - 40) / 840]);
    const maneras = hoja.fila({ x: 40, y: bien.y + bien.alto + 60, ancho: 840, hueco: 18 }, [
      { titulo: 'Recorrer el árbol', texto: 'Lo más corto de escribir.', pie: 'interpretar' },
      { titulo: 'Máquina de pila', texto: 'Instrucciones propias, de una en una.', pie: 'ejecutarEnMaquina' },
      { titulo: 'LLVM', texto: 'Lo compila Clang, como a un programa en C.', pie: 'emitirIr' },
      { titulo: 'x86-64', texto: 'Optimizado y con sus registros repartidos.', pie: 'generarX86' },
    ]);
    for (const manera of maneras)
      hoja.flecha([bien, 'abajo', (manera.x + manera.ancho / 2 - 40) / 840], [manera, 'arriba']);
    const suelo = Math.max(...maneras.map((manera) => manera.y + manera.alto));
    hoja.texto(
      { x: 460, y: suelo + 20, ancho: 800 },
      'Las cuatro tienen que dar lo mismo, hasta la columna del fallo. Se comprueba con mil programas al azar.',
      { tamano: 15, cara: 'cursiva', ancla: 'middle' },
    );
  },
};
export default diagrama;
