#include <cstdio>

// region: divide
constexpr int divide(int a, int b) {
    if (b == 0) throw "no se puede dividir entre cero";
    return a / b;
}

__global__ void kernel(int *x, int b) {
    x[0] = divide(12, b);
    x[1] = 1;
}
// endregion

int main() {
    int *x;
    cudaMalloc(&x, 2 * sizeof *x);
    for (int b : {4, 0}) {
        int a[2] = {-1, -1};
        cudaMemcpy(x, a, sizeof a, cudaMemcpyHostToDevice);
        kernel<<<1, 1>>>(x, b);
        cudaError_t error = cudaMemcpy(a, x, sizeof a, cudaMemcpyDeviceToHost);
        std::printf("entre %d: %d y %d, %s\n", b, a[0], a[1], cudaGetErrorString(error));
    }
}
