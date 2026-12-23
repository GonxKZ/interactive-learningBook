#include <cstdio>
#include <cstdlib>
#include <cstring>

void mirar(const char *cuando) {
    std::printf("%s\n", cuando);
    std::fflush(stdout);
    std::system("nvidia-smi --query-gpu=pcie.link.gen.current,pcie.link.gen.max,pcie.link.width.current --format=csv,noheader |"
                " awk -F', ' '{ printf \"  generacion %s de %s, %s carriles\\n\", $1, $2, $3 }'");
}

int main() {
    mirar("sin hacer nada");
    const size_t BYTES = 256 << 20;
    char *cpu, *gpu;
    cudaMallocHost(&cpu, BYTES);
    cudaMalloc(&gpu, BYTES);
    std::memset(cpu, 1, BYTES);
    for (int vez = 0; vez < 100; ++vez) cudaMemcpyAsync(gpu, cpu, BYTES, cudaMemcpyHostToDevice, 0);
    mirar("con cien copias pendientes");
    cudaDeviceSynchronize();
}
