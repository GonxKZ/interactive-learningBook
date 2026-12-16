/** Una mesa registrada, reducida a lo que se lee sin ejecutarla: su ficha y sus escenas. */
export default {
  ficha: {
    id: 'lab01/cache',
    titulo: 'Una caché pequeña',
    resumen: 'Aciertos y fallos en una caché de cuatro líneas.',
    representa: ['Los aciertos y los fallos.'],
    omite: ['La coherencia entre núcleos.'],
    fuentes: [{ recurso: 'r-c23', lugar: 'cap. 2' }],
  },
  usar: <Resultado>(con: (mesa: { readonly escenarios: readonly { readonly id: string }[] }) => Resultado) =>
    con({ escenarios: [{ id: 'recorrido' }, { id: 'conflicto' }] }),
};
