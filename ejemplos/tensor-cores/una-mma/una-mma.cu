#include <cuda_fp16.h>
#include <mma.h>

#include <cstdio>

constexpr int M = 16, N = 8, K = 16;

struct Sitio {
    int fila, columna;
};
// region: reparto
// Qué guarda cada carril, según el manual de PTX.
__host__ __device__ Sitio en_a(int carril, int i) {
    return {carril / 4 + (i / 2 % 2) * 8, carril % 4 * 2 + i % 2 + i / 4 * 8};
}
__host__ __device__ Sitio en_b(int carril, int i) { return {carril % 4 * 2 + i % 2 + i / 2 * 8, carril / 4}; }
__host__ __device__ Sitio en_c(int carril, int i) { return {carril / 4 + i / 2 * 8, carril % 4 * 2 + i % 2}; }
// endregion

// region: kernel
__global__ void una_mma(const half *A, const half *B, float *C) {
    const int carril = threadIdx.x;
    alignas(4) half a[8], b[4];
    float c[4] = {};
    for (int i = 0; i < 8; i++) a[i] = A[en_a(carril, i).fila * K + en_a(carril, i).columna];
    for (int i = 0; i < 4; i++) b[i] = B[en_b(carril, i).fila * N + en_b(carril, i).columna];
    const unsigned *de_dos_en_dos_a = reinterpret_cast<const unsigned *>(a);
    const unsigned *de_dos_en_dos_b = reinterpret_cast<const unsigned *>(b);
    asm volatile("mma.sync.aligned.m16n8k16.row.col.f32.f16.f16.f32 "
                 "{%0,%1,%2,%3}, {%4,%5,%6,%7}, {%8,%9}, {%0,%1,%2,%3};"
                 : "+f"(c[0]), "+f"(c[1]), "+f"(c[2]), "+f"(c[3])
                 : "r"(de_dos_en_dos_a[0]), "r"(de_dos_en_dos_a[1]), "r"(de_dos_en_dos_a[2]),
                   "r"(de_dos_en_dos_a[3]), "r"(de_dos_en_dos_b[0]), "r"(de_dos_en_dos_b[1]));
    for (int i = 0; i < 4; i++) C[en_c(carril, i).fila * N + en_c(carril, i).columna] = c[i];
}
// endregion

// region: wmma
__global__ void con_wmma(const half *A, const half *B, float *C) {
    using namespace nvcuda;
    wmma::fragment<wmma::matrix_a, 16, 16, 16, half, wmma::row_major> a;
    wmma::fragment<wmma::matrix_b, 16, 16, 16, half, wmma::row_major> b;
    wmma::fragment<wmma::accumulator, 16, 16, 16, float> c;
    wmma::load_matrix_sync(a, A, 16);
    wmma::load_matrix_sync(b, B, 16);
    wmma::fill_fragment(c, 0.0f);
    wmma::mma_sync(c, a, b, c);
    wmma::store_matrix_sync(C, c, 16, wmma::mem_row_major);
}
// endregion

template <int CUANTOS, typename Reparto>
void lista(Reparto en, int carril) {
    char texto[64] = {};
    int n = 0;
    for (int i = 0; i < CUANTOS; i++)
        n += std::snprintf(&texto[n], sizeof(texto) - n, "%d,%d ", en(carril, i).fila, en(carril, i).columna);
    std::printf(" %-*s|", CUANTOS * 5 + 1, texto);
}

int main() {
    half a[M * K], b[K * N];
    float buena[M * N] = {}, c[M * N];
    for (int i = 0; i < M * K; i++) a[i] = __float2half(i % 13 - 6);
    for (int i = 0; i < K * N; i++) b[i] = __float2half(i % 11 - 5);
    for (int i = 0; i < M; i++)
        for (int j = 0; j < N; j++)
            for (int k = 0; k < K; k++) buena[i * N + j] += __half2float(a[i * K + k]) * __half2float(b[k * N + j]);
    half *A, *B;
    float *C;
    cudaMalloc(&A, sizeof(a));
    cudaMalloc(&B, sizeof(b));
    cudaMalloc(&C, sizeof(c));
    cudaMemcpy(A, a, sizeof(a), cudaMemcpyHostToDevice);
    cudaMemcpy(B, b, sizeof(b), cudaMemcpyHostToDevice);
    una_mma<<<1, 32>>>(A, B, C);
    cudaMemcpy(c, C, sizeof(c), cudaMemcpyDeviceToHost);

    std::printf("carril | de A, fila y columna                    | de B                 | de C                 |\n");
    for (int carril : {0, 1, 2, 3, 4, 31}) {
        std::printf("%6d |", carril);
        lista<8>(en_a, carril);
        lista<4>(en_b, carril);
        lista<4>(en_c, carril);
        std::puts("");
    }
    int iguales = 0;
    for (int i = 0; i < M * N; i++) iguales += c[i] == buena[i];
    std::printf("%d de los %d resultados son los de los tres bucles\n", iguales, M * N);
}
