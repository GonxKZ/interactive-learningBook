#include <cstdio>

const int CASILLAS = 1024, SALTOS = 4096;

// region: kernel
// Cada casilla dice cuál es la siguiente, así que ninguna lectura puede empezar hasta que acaba la anterior.
template <bool COMPARTIDA>
__global__ void perseguir(const int *tabla, long long *ciclos, int *fin) {
    __shared__ int copia[COMPARTIDA ? CASILLAS : 1];
    int i = 0;
    for (int k = 0; k < CASILLAS; ++k)
        if (COMPARTIDA)
            copia[k] = tabla[k];
        else
            i = tabla[i];  // una vuelta entera antes de contar, para que la tabla esté ya en la L1
    long long antes = clock64();
    for (int k = 0; k < SALTOS; ++k) i = COMPARTIDA ? copia[i] : tabla[i];
    if (i == CASILLAS) *fin = 0;  // no pasa nunca, y obliga a esperar a la última
    long long despues = clock64();
    if (threadIdx.x == 0) *ciclos = despues - antes, *fin = i;
}
// endregion

int main() {
    int casillas[CASILLAS], *tabla, *fin;
    long long *ciclos, suyos;
    for (int i = 0; i < CASILLAS; ++i) casillas[i] = (i + 37) % CASILLAS;
    cudaMalloc(&tabla, sizeof casillas);
    cudaMalloc(&fin, sizeof *fin);
    cudaMalloc(&ciclos, sizeof *ciclos);
    cudaMemcpy(tabla, casillas, sizeof casillas, cudaMemcpyHostToDevice);
    std::printf("          ciclos por lectura\nhilos      en la L1  compartida\n");
    for (int hilos : {1, 32}) {
        std::printf("%5d   ", hilos);
        for (bool compartida : {false, true}) {
            for (int vez = 0; vez < 3; ++vez)
                (compartida ? perseguir<true> : perseguir<false>)<<<1, hilos>>>(tabla, ciclos, fin);
            cudaMemcpy(&suyos, ciclos, sizeof suyos, cudaMemcpyDeviceToHost);
            std::printf("%11.1f", double(suyos) / SALTOS);
        }
        std::printf("\n");
    }
    cudaFree(tabla);
    cudaFree(fin);
    cudaFree(ciclos);
}
