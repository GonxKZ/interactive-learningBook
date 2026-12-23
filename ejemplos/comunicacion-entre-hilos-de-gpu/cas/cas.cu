#include <cstdio>
#include <cuda/std/bit>

// region: multiplica
/** Multiplica *sitio por x. Devuelve las veces que ha tenido que intentarlo. */
__device__ int multiplica(float *sitio, float x) {
    unsigned *bits = reinterpret_cast<unsigned *>(sitio);
    unsigned visto = *bits;
    for (int intentos = 1;; ++intentos) {
        float nuevo = cuda::std::bit_cast<float>(visto) * x;
        unsigned habia = atomicCAS(bits, visto, cuda::std::bit_cast<unsigned>(nuevo));
        if (habia == visto) return intentos;
        visto = habia;
    }
}
// endregion

const float POCO = 1.00001f;

__global__ void todos_multiplican(float *producto, unsigned long long *intentos, int hilos) {
    if (blockIdx.x * blockDim.x + threadIdx.x >= hilos) return;
    unsigned long long mios = multiplica(producto, POCO);
    atomicAdd(intentos, mios);
}

int main() {
    float *producto;
    unsigned long long *intentos, cuantos;
    cudaMalloc(&producto, 4);
    cudaMalloc(&intentos, 8);
    std::printf("  hilos    producto   en la CPU   intentos por hilo\n");
    for (int hilos : {1, 2, 8, 32, 256, 1024, 8192, 55296}) {
        float p = 1, en_cpu = 1;
        cudaMemcpy(producto, &p, 4, cudaMemcpyHostToDevice);
        cudaMemset(intentos, 0, 8);
        todos_multiplican<<<(hilos + 255) / 256, 256>>>(producto, intentos, hilos);
        cudaMemcpy(&p, producto, 4, cudaMemcpyDeviceToHost);
        cudaMemcpy(&cuantos, intentos, 8, cudaMemcpyDeviceToHost);
        for (int i = 0; i < hilos; ++i) en_cpu *= POCO;
        std::printf("%7d%12.6f%12.6f%12.1f\n", hilos, p, en_cpu, double(cuantos) / hilos);
    }
}
