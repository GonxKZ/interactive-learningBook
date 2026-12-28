#include <cuda_fp16.h>
#include <mma.h>
using namespace nvcuda;

// Un solo warp multiplica dos teselas de 16 x 16.
__global__ void una_tesela(const half *A, const half *B, float *C, int n) {
    alignas(32) __shared__ half a[16][16], b[16][16];
    const int t = threadIdx.x;
    wmma::fragment<wmma::matrix_a, 16, 16, 16, half, wmma::row_major> de_a;
    wmma::fragment<wmma::matrix_b, 16, 16, 16, half, wmma::row_major> de_b;
    wmma::fragment<wmma::accumulator, 16, 16, 16, float> suma;
    wmma::fill_fragment(suma, 0.0f);
    // region: tesela
    // En Triton, todo esto es:
    //   suma = tl.dot(tl.load(a), tl.load(b), suma)
    const int fila = t / 2, columna = t % 2 * 8;
    *reinterpret_cast<int4 *>(&a[fila][columna]) =
        *reinterpret_cast<const int4 *>(&A[fila * n + columna]);
    *reinterpret_cast<int4 *>(&b[fila][columna]) =
        *reinterpret_cast<const int4 *>(&B[fila * n + columna]);
    __syncthreads();
    wmma::load_matrix_sync(de_a, a[0], 16);
    wmma::load_matrix_sync(de_b, b[0], 16);
    wmma::mma_sync(suma, de_a, de_b, suma);
    // endregion
    wmma::store_matrix_sync(C, suma, n, wmma::mem_row_major);
}
