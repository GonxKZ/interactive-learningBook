import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'gemm',
  nombre: 'GEMM',
  ingles: 'general matrix multiply',
  variantes: ['GEMM', 'SGEMM', 'DGEMM', 'general matrix multiplication'],
  necesidad:
    'Muchísimos programas acaban multiplicando dos matrices y sumando el resultado a otra. Si cada uno escribiera ese bucle, todos irían despacio y cada GPU nueva obligaría a rehacerlos.',
  definicion:
    'La operación C = α·A·B + β·C sobre matrices sin ninguna forma especial, con el nombre que tiene en la biblioteca BLAS. La letra de delante dice el tipo. SGEMM es la de `float` y DGEMM la de `double`.',
  frontera:
    'El nombre dice qué se calcula, y no cómo. Dos GEMM correctas pueden sumar los productos en distinto orden y no coincidir en los últimos bits.',
  falsosAmigos: [
    {
      palabra: 'general',
      idioma: 'en',
      aclaracion:
        'No quiere decir que sirva para todo. En BLAS una matriz general es la que no es triangular, ni simétrica, ni de bandas, que tienen sus propias operaciones.',
    },
  ],
  lenguajes: {
    c: {
      como: 'La norma no trae ninguna. Las bibliotecas BLAS se llaman con `cblas_sgemm`, que admite las matrices por filas.',
      codigo: 'cblas_sgemm(CblasRowMajor, CblasNoTrans, CblasNoTrans, m, n, k, 1, A, k, B, n, 0, C, n);',
    },
    cpp: {
      como: 'Desde C++26 está `std::linalg::matrix_product`, que recibe las matrices como `std::mdspan`.',
      codigo: 'std::linalg::matrix_product(A, B, C);',
    },
    java: {
      noExiste: 'La biblioteca estándar no trae ninguna. Se escribe el bucle o se usa una biblioteca aparte.',
    },
    python: {
      como: 'El operador `@` es para esto, pero los tipos del lenguaje no lo tienen. NumPy sí, y para los `float` llama a una biblioteca BLAS.',
      codigo: 'C = A @ B',
    },
    rust: {
      noExiste: 'La biblioteca estándar no trae matrices. Hay paquetes que sí, como `ndarray`.',
    },
    cuda: {
      como: '`cublasSgemm` y sus hermanas. Las matrices van por columnas, así que con las de C se cambian de sitio A y B.',
      codigo: 'cublasSgemm(cublas, CUBLAS_OP_N, CUBLAS_OP_N, n, m, k, &uno, B, n, A, k, &cero, C, n);',
    },
  },
  vecinos: [
    {
      termino: 'micronucleo-de-gemm',
      vinculo: 'se-implementa-con',
      explicacion:
        'En la CPU, el bucle de dentro es una función pequeña que lleva unos cuantos resultados en registros.',
    },
    {
      termino: 'tesela-de-bloque',
      vinculo: 'se-implementa-con',
      explicacion: 'En la GPU, el resultado se reparte en rectángulos, y cada bloque de hilos calcula uno.',
    },
  ],
  citas: [{ recurso: '17-2026-nvidia-cublas-13-5', lugar: '§2.7.1' }],
});
