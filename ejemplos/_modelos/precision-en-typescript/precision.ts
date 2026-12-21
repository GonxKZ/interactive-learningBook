// number es un double de 64 bits: los enteros son exactos hasta 2^53 y a partir de ahí se saltan.
const limite: number = 2 ** 53;
console.log(limite, limite + 1, limite + 1 === limite);

// bigint no tiene límite.
const exacto: bigint = 2n ** 53n;
console.log(exacto + 1n);
