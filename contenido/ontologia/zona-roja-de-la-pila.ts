import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'zona-roja-de-la-pila',
  nombre: 'zona roja',
  ingles: 'red zone',
  variantes: ['zona roja de la pila'],
  necesidad:
    'Una función corta que no llama a nadie gasta dos instrucciones en mover el puntero de pila, solo para dejarlo donde estaba.',
  definicion:
    'Los 128 bytes que hay por debajo del [[puntero-de-pila|puntero de pila]] en la ABI System V de x86-64. El sistema operativo promete no tocarlos cuando interrumpe al programa.',
  frontera:
    'Sirve a funciones que no llaman a otras, porque el siguiente `call` escribe justo ahí. El código del núcleo del sistema operativo no puede usarla. Ni AAPCS64 ni la psABI de RISC-V la tienen.',
  falsosAmigos: [
    {
      palabra: 'redzone',
      idioma: 'en',
      aclaracion:
        'AddressSanitizer llama así a los bytes que pone alrededor de cada bloque para detectar desbordamientos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'pila', vinculo: 'parte-de', explicacion: 'Está justo por debajo de la cima.' },
    { termino: 'puntero-de-pila', vinculo: 'presupone', explicacion: 'Se mueve con él.' },
  ],
  citas: [{ recurso: 'system-v-2025-amd64-psabi', lugar: '§3.2.2 y §A.2.2' }],
});
