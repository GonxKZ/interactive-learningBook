export default {
  ficha: {
    id: 'ins-texto',
    titulo: 'El texto y el tiempo',
    resumen: 'Un nombre en el texto y su objeto en la memoria.',
    representa: ['El ámbito de cada nombre.'],
    omite: ['La optimización.'],
    fuentes: [{ recurso: 'r-cpp23', lugar: '§6.4' }],
  },
  usar: <Resultado>(
    con: (laboratorio: { readonly escenarios: readonly { readonly id: string }[] }) => Resultado,
  ) => con({ escenarios: [{ id: 'solar' }] }),
};
