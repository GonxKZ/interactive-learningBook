#include <cstdio>
#include "escalar.cu"

int main() {
    // region: llamadas
    const float x[4] = {3, 3, 3, 3};
    float *gx, *y, sale[4];
    cudaMalloc(&gx, sizeof x);
    cudaMalloc(&y, sizeof x);
    cudaMemcpy(gx, x, sizeof x, cudaMemcpyHostToDevice);
    for (auto kernel : {escalar, escalar_restrict}) {
        const float inicio[4] = {2, 0, 0, 0};
        cudaMemcpy(y, inicio, sizeof inicio, cudaMemcpyHostToDevice);
        kernel<<<1, 1>>>(gx, y, y);
        // endregion
        cudaMemcpy(sale, y, sizeof sale, cudaMemcpyDeviceToHost);
        std::printf("%-17s %g %g %g %g\n",
                    kernel == escalar ? "sin __restrict__" : "con __restrict__",
                    sale[0], sale[1], sale[2], sale[3]);
    }
    cudaFree(gx);
    cudaFree(y);
}
