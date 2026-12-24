#include <cstdio>
#include <vector>

// region: suma
constexpr int suma_hasta(int n) {
    std::vector<int> v;
    for (int i = 0; i < n; ++i) v.push_back(i);
    int suma = 0;
    for (int uno : v) suma += uno;
    return suma;
}

__global__ void kernel(int *x, int n) { *x = suma_hasta(n); }
// endregion

int main() {
    int *x, suma = -1;
    cudaMalloc(&x, sizeof *x);
    kernel<<<1, 1>>>(x, 5);
    cudaError_t error = cudaMemcpy(&suma, x, sizeof suma, cudaMemcpyDeviceToHost);
    std::printf("en la CPU: %d\nen la GPU: %d, %s\n", suma_hasta(5), suma, cudaGetErrorString(error));
}
