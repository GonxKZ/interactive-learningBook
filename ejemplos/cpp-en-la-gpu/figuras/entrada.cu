#include <cstdint>
#include <cstdio>
#include <cstdlib>
#include <new>

struct Figura {
    __host__ __device__ virtual float area() const = 0;
};

struct Cuadrado : Figura {
    float lado;
    __host__ __device__ Cuadrado(float l) : lado(l) {}
    __host__ __device__ float area() const override { return lado * lado; }
};

__global__ void construye(void *sitio) { new (sitio) Cuadrado(3); }

__global__ void mide(const Figura *figura, float *area) { *area = figura->area(); }

// Construye el cuadrado en la GPU, le da una tabla con la entrada que se pida y lo mide.
int main(int, char **argumentos) {
    float area = -1, *x;
    void *sitio;
    std::uint64_t entrada = std::strtoull(argumentos[1], nullptr, 10), *tabla;
    cudaMalloc(&x, sizeof *x);
    cudaMalloc(&sitio, sizeof(Cuadrado));
    cudaMalloc(&tabla, sizeof *tabla);
    construye<<<1, 1>>>(sitio);
    cudaMemcpy(tabla, &entrada, sizeof entrada, cudaMemcpyHostToDevice);
    cudaMemcpy(sitio, &tabla, sizeof tabla, cudaMemcpyHostToDevice);
    mide<<<1, 1>>>(static_cast<const Figura *>(sitio), x);
    cudaError_t error = cudaMemcpy(&area, x, sizeof area, cudaMemcpyDeviceToHost);
    std::printf("entrada %2s: área %g, %s\n", argumentos[1], area, cudaGetErrorString(error));
}
