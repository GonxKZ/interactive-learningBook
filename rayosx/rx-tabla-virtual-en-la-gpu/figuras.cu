#include <cstdio>
#include <new>

// region: figuras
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
// endregion

void mira(const char *cual, const void *sitio, float *x) {
    void *tabla;
    cudaMemcpy(&tabla, sitio, sizeof tabla, cudaMemcpyDeviceToHost);
    mide<<<1, 1>>>(static_cast<const Figura *>(sitio), x);
    float area = -1;
    cudaError_t error = cudaMemcpy(&area, x, sizeof area, cudaMemcpyDeviceToHost);
    std::printf("%s\n  su tabla está en %p\n  área %g, %s\n", cual, tabla, area, cudaGetErrorString(error));
}

int main() {
    float *x;
    void *sitio;
    cudaMalloc(&x, sizeof *x);
    cudaMalloc(&sitio, sizeof(Cuadrado));

    // region: dos-maneras
    construye<<<1, 1>>>(sitio);
    mira("construido en la GPU", sitio, x);

    Cuadrado cuadrado(3);
    cudaMemcpy(sitio, &cuadrado, sizeof cuadrado, cudaMemcpyHostToDevice);
    mira("construido en la CPU y copiado", sitio, x);
    // endregion
}
