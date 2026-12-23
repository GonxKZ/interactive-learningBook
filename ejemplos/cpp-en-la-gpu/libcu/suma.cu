#include <cstdio>
#include <cuda/std/inplace_vector>
#include <cuda/std/optional>
#include <cuda/std/span>

// region: suma
constexpr int cabida = 8;

__host__ __device__ int suma_hasta(int n) {
    cuda::std::inplace_vector<int, cabida> v;
    for (int i = 0; i < n; ++i) v.push_back(i);
    int suma = 0;
    for (int uno : v) suma += uno;
    return suma;
}
// endregion

// region: primero
__host__ __device__ cuda::std::optional<int> primer_negativo(cuda::std::span<const int> v) {
    for (int uno : v)
        if (uno < 0) return uno;
    return cuda::std::nullopt;
}
// endregion

__global__ void kernel(int *x, int n) {
    int prueba[] = {4, -2, 3};
    x[1] = primer_negativo(prueba).value_or(0);
    x[0] = suma_hasta(n);
}

int main() {
    int *x;
    cudaMalloc(&x, 2 * sizeof *x);
    for (int n : {5, 9}) {
        int a[2] = {-1, -1};
        kernel<<<1, 1>>>(x, n);
        cudaError_t error = cudaMemcpy(a, x, sizeof a, cudaMemcpyDeviceToHost);
        std::printf("con %d números: suma %d, primer negativo %d, %s\n", n, a[0], a[1], cudaGetErrorString(error));
    }
}
