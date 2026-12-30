/** El testigo con los hitos de la biblioteca, para verlo en una muestra. */
import { prepararCorte } from '#aplicacion/historia/corte.ts';
import { prepararTestigo } from '#aplicacion/historia/testigo.ts';
import type { Testigo } from '#aplicacion/historia/testigo.ts';
import { vinculosContados } from '#aplicacion/historia/uniones.ts';
import { indexarHistoria } from '#dominio/hipergrafo/consultas.ts';
import { abrirLibro } from '#ui/composicion/libro.ts';

export async function testigoReal(): Promise<Testigo> {
  const { biblioteca, contenido } = await abrirLibro();
  const { hipergrafo } = biblioteca;
  const vista = prepararCorte({ hipergrafo, plan: contenido.plan }, { separacion: 1.2 });
  return prepararTestigo(vista, vinculosContados(indexarHistoria(hipergrafo)));
}
