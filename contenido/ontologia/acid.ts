import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'acid',
  nombre: 'ACID',
  ingles: 'ACID',
  variantes: [],
  necesidad:
    'Al hablar de lo que promete una base de datos hacen falta cuatro cosas distintas, y conviene poder señalar cuál falla.',
  definicion:
    'Sigla de las cuatro propiedades que se piden a una transacción. Atomicidad, que se haga entera o no se haga. Consistencia, que respete las reglas de los datos. Aislamiento, que no note que hay otras. Durabilidad, que lo confirmado sobreviva a un fallo.',
  frontera:
    'Son definiciones informales. La consistencia es cosa del programa, y la base de datos solo vigila las reglas que se le han dado. El aislamiento tiene niveles, y una base de datos puede anunciarse como ACID y no ser serializable si nadie lo pide.',
  falsosAmigos: [
    {
      palabra: 'consistencia',
      idioma: 'es',
      aclaracion:
        'En sistemas distribuidos quiere decir otra cosa, que todas las copias de un dato den la misma respuesta.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'transaccion', vinculo: 'presupone', explicacion: 'Son propiedades de una transacción.' },
  ],
  citas: [
    {
      recurso: '16_pap_2007_hellerstein_stonebraker_hamilton_architecture_database_system',
      lugar: '§6.1, pp. 79-80',
    },
    { recurso: '16_gui_2024_cmu_15445_16_concurrencycontrol', lugar: '§3, p. 2' },
  ],
});
