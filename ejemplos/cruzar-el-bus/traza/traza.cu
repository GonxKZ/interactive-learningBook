#include <cstdlib>
#include <cstring>

int main() {
    const size_t BYTES = 64 << 20;
    char *corriente = static_cast<char *>(std::malloc(BYTES)), *fijada, *gpu;
    cudaMallocHost(&fijada, BYTES);
    cudaMalloc(&gpu, BYTES);
    std::memset(corriente, 1, BYTES);
    std::memset(fijada, 1, BYTES);
    for (int vez = 0; vez < 3; ++vez) {
        cudaMemcpy(gpu, corriente, BYTES, cudaMemcpyHostToDevice);
        cudaMemcpy(gpu, fijada, BYTES, cudaMemcpyHostToDevice);
    }
}
