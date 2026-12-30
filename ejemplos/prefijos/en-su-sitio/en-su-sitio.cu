#include <cstdio>
#include <cstdlib>

// region: kernels
__global__ void con_un_vector(int *salida) {
    __shared__ int s[1024];
    int t = threadIdx.x;
    s[t] = 1;
    __syncthreads();
    for (int d = 1; d < blockDim.x; d *= 2) {
        if (t >= d) s[t] += s[t - d];
        __syncthreads();
    }
    salida[t] = s[t];
}

__global__ void con_dos_vectores(int *salida) {
    __shared__ int s[2][1024];
    int t = threadIdx.x, cara = 0;
    s[0][t] = 1;
    __syncthreads();
    for (int d = 1; d < blockDim.x; d *= 2) {
        s[1 - cara][t] = s[cara][t] + (t >= d ? s[cara][t - d] : 0);
        cara = 1 - cara;
        __syncthreads();
    }
    salida[t] = s[cara][t];
}
// endregion

int main(int cuantos, char **textos) {
    int *salida, leida[1024];
    cudaMalloc(&salida, sizeof(leida));
    const int cual = cuantos > 1 ? std::atoi(textos[1]) : 0;
    for (int hilos : {32, 1024})
        for (int vectores = 1; vectores <= 2; vectores++) {
            if (cual != 0 && (cual != vectores || hilos == 32)) continue;
            if (vectores == 1) con_un_vector<<<1, hilos>>>(salida);
            else con_dos_vectores<<<1, hilos>>>(salida);
            cudaMemcpy(leida, salida, hilos * sizeof(int), cudaMemcpyDeviceToHost);
            int bien = 0, primero = hilos;
            for (int i = hilos - 1; i >= 0; i--)
                if (leida[i] == i + 1) bien++;
                else primero = i;
            std::printf("%4d hilos, %s: %4d bien", hilos, vectores == 1 ? "un vector  " : "dos vectores", bien);
            if (primero < hilos) std::printf(", y en el sitio %d hay %d", primero, leida[primero]);
            std::printf("\n");
        }
}
