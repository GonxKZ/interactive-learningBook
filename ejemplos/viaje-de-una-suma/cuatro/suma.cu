#include <cub/cub.cuh>
#include <cstdio>
#include <cstring>
#include <vector>

int main() {
    int n = 1 << 24;
    std::vector<float> lista(n);
    unsigned z = 1;
    for (float &numero : lista) {
        z = z * 1664525 + 1013904223;
        numero = (z >> 8) * 0x1p-24f;
    }
    float *x, *total, s;
    cudaMalloc(&x, n * sizeof(float));
    cudaMalloc(&total, sizeof(float));
    cudaMemcpy(x, lista.data(), n * sizeof(float), cudaMemcpyHostToDevice);
    // region: suma
    size_t hueco;
    void *sitio;
    cub::DeviceReduce::Sum(nullptr, hueco, x, total, n);
    cudaMalloc(&sitio, hueco);
    cub::DeviceReduce::Sum(sitio, hueco, x, total, n);
    // endregion
    cudaMemcpy(&s, total, sizeof(float), cudaMemcpyDeviceToHost);
    unsigned bits;
    std::memcpy(&bits, &s, sizeof bits);
    std::printf("la GPU   %-18.1f %08x\n", s, bits);
}
