import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'arbol-kd',
  nombre: 'árbol kd',
  ingles: 'kd-tree',
  variantes: ['árboles kd', 'kd-tree', 'k-d tree'],
  necesidad: 'Al rayo le conviene mirar primero lo que tiene más cerca y parar en cuanto da en algo.',
  definicion:
    'Árbol que corta el espacio en dos con un plano, y luego cada mitad, siempre en paralelo a los ejes. En cada trozo se apuntan las cosas que lo tocan.',
  frontera:
    'Los trozos no se pisan, así que se recorren por orden. A cambio, una cosa que esté en medio de un corte se apunta en los dos lados, y si algo se mueve hay que volver a cortar.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'particion-espacial',
      vinculo: 'es-un',
      explicacion: 'Reparte el espacio, y no las cosas que hay en él.',
    },
    {
      termino: 'jerarquia-de-volumenes-envolventes',
      vinculo: 'alternativa-a',
      explicacion: 'Ahí cada cosa está una sola vez y las cajas pueden solaparse.',
    },
  ],
  citas: [
    { recurso: '15_pap_2007_wald_fast_sah_bvh_construction', lugar: 'p. 2' },
    { recurso: '15_lib_2023_pharr_jakob_humphreys_pbrt4_bvh', lugar: '§ 7.3' },
  ],
});
