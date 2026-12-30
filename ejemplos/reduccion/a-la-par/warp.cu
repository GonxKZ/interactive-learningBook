#include <cstdio>

// region: a-la-par
__device__ void a_la_par(volatile int *s, int t) {
    for (int d = 32; d > 0; d /= 2) s[t] = s[t] + s[t + d];
}
// endregion

// region: con-espera
__device__ void con_espera(int *s, int t) {
    int suma = s[t];
    for (int d = 32; d > 0; d /= 2) {
        suma += s[t + d];
        __syncwarp();
        s[t] = suma;
        __syncwarp();
    }
}
// endregion

// region: kernels
__global__ void juntos(int *suma) {
    __shared__ int s[64];
    int t = threadIdx.x;
    s[t] = 1;
    __syncthreads();
    if (t < 32) a_la_par(s, t);
    if (t == 0) *suma = s[0];
}

__global__ void en_dos_ramas(int *suma) {
    __shared__ int s[64];
    int t = threadIdx.x;
    s[t] = 1;
    __syncthreads();
    if (t < 16) a_la_par(s, t);
    else if (t < 32) a_la_par(s, t);
    if (t == 0) *suma = s[0];
}
// endregion

__global__ void en_dos_ramas_con_espera(int *suma) {
    __shared__ int s[64];
    int t = threadIdx.x;
    s[t] = 1;
    __syncthreads();
    if (t < 16) con_espera(s, t);
    else if (t < 32) con_espera(s, t);
    if (t == 0) *suma = s[0];
}

int main(int argc, char **argv) {
    int cual = argc > 1 ? argv[1][0] - '0' : 0;  // 0, los tres
    int *suma, copia = 0;
    cudaMalloc(&suma, sizeof(int));
    auto escribir = [&](const char *que) {
        cudaMemcpy(&copia, suma, sizeof(int), cudaMemcpyDeviceToHost);
        std::printf("%-29s %3d\n", que, copia);
    };
    if (cual == 0 || cual == 1) {
        juntos<<<1, 64>>>(suma);
        escribir("juntos");
    }
    if (cual == 0) {
        en_dos_ramas<<<1, 64>>>(suma);
        escribir("en dos ramas");
    }
    if (cual == 0 || cual == 3) {
        en_dos_ramas_con_espera<<<1, 64>>>(suma);
        escribir("en dos ramas, con __syncwarp");
    }
}
