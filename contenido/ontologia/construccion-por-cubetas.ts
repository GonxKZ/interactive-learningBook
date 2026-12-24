import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'construccion-por-cubetas',
  nombre: 'construcción por cubetas',
  ingles: 'binned construction',
  variantes: ['constructor por cubetas', 'binned SAH'],
  necesidad:
    'Probar todos los cortes de un nodo obliga a tener las cosas ordenadas por los tres ejes, y con un millón de triángulos cuesta más que lanzar los rayos.',
  definicion:
    'Manera de elegir por dónde partir un nodo mirando solo unos pocos cortes a la misma distancia. Las cosas se echan en las cubetas que quedan entre ellos, sin ordenarlas.',
  frontera:
    'Dos montones que caigan en la misma cubeta no se pueden separar en ese nodo. Con dieciséis pasa poco, y al bajar un nivel las cubetas son más pequeñas.',
  falsosAmigos: [
    {
      palabra: 'bucket',
      idioma: 'en',
      aclaracion: 'También se llama así a las casillas de una tabla hash. Aquí son franjas del espacio.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'heuristica-de-area-superficial',
      vinculo: 'presupone',
      explicacion: 'Con ella se compara lo que cuesta cada corte.',
    },
    {
      termino: 'jerarquia-de-volumenes-envolventes',
      vinculo: 'presupone',
      explicacion: 'Es una forma de construirla.',
    },
  ],
  citas: [
    { recurso: '15_pap_2007_wald_fast_sah_bvh_construction', lugar: 'pp. 3–5' },
    { recurso: '15_lib_2023_pharr_jakob_humphreys_pbrt4_bvh', lugar: '§ 7.3.2' },
  ],
});
