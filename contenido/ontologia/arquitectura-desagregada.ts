import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'arquitectura-desagregada',
  nombre: 'arquitectura desagregada',
  ingles: 'unbundled architecture',
  variantes: ['arquitecturas desagregadas', 'base de datos desagregada', 'unbundled database'],
  necesidad:
    'En una base de datos corriente el mismo proceso ordena, comprueba, registra y guarda. Si se queda corto en una de esas cosas hay que poner otra máquina que las haga todas.',
  definicion:
    'Manera de construir una base de datos con un proceso distinto para cada trabajo. Las transacciones, el registro y el almacenamiento van por separado, y se añaden máquinas donde haga falta.',
  frontera:
    'Cada escritura pasa por más máquinas, y si se apaga una de las que confirman hay que saber qué hacer con las demás.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'control-optimista',
      vinculo: 'se-implementa-con',
      explicacion: 'En FoundationDB unos procesos solo se dedican a buscar conflictos.',
    },
    {
      termino: 'registro-de-escritura-anticipada',
      vinculo: 'se-implementa-con',
      explicacion: 'El registro es lo que une a quien confirma con quien guarda.',
    },
  ],
  citas: [
    { recurso: '16_pap_2021_zhou_foundationdb_unbundled_kv_store_sigmod', lugar: '§1, p. 2, y §2.3.2, p. 3' },
  ],
});
