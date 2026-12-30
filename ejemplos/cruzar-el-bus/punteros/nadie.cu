#include <csignal>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <sys/wait.h>
#include <unistd.h>

__global__ void leer(const int *cual, int *copia) { *copia = *cual; }

void al_caer(int, siginfo_t *que, void *) {
    const char *motivo = que->si_code == SEGV_ACCERR ? "SEGV_ACCERR\n" : "SEGV_MAPERR\n";
    if (write(STDOUT_FILENO, motivo, std::strlen(motivo)) < 0) std::_Exit(1);
    std::_Exit(0);
}

/** Cada cosa se hace en un proceso aparte, y así la que se cae no se lleva a las demás. */
void probar(const char *que, auto &&hacer) {
    std::printf("%-30s", que);
    std::fflush(stdout);
    if (fork() == 0) {
        struct sigaction aviso {};
        aviso.sa_flags = SA_SIGINFO;
        aviso.sa_sigaction = al_caer;
        sigaction(SIGSEGV, &aviso, nullptr);
        hacer();
        std::fflush(stdout);
        std::_Exit(0);
    }
    wait(nullptr);
}

void contar(cudaError_t error) { std::printf("%s\n", cudaGetErrorName(error)); }
void contar(const char *cuando, cudaError_t error) { std::printf("%-30s%s\n", cuando, cudaGetErrorName(error)); }

int main() {
    int *de_nadie = reinterpret_cast<int *>(0x123456789000), *gpu, *otra;
    std::printf("con un número que no ha dado nadie\n");
    probar("  preguntar a CUDA", [&] {
        cudaPointerAttributes que;
        cudaPointerGetAttributes(&que, de_nadie);
        std::printf(que.type == cudaMemoryTypeUnregistered ? "no es de CUDA\n" : "es de CUDA\n");
    });
    probar("  copiar desde esa memoria", [&] {
        cudaMalloc(&gpu, sizeof(int));
        contar(cudaMemcpy(gpu, de_nadie, sizeof(int), cudaMemcpyDefault));
    });
    probar("  leerlo desde la CPU", [&] { std::printf("%d\n", *de_nadie); });
    probar("  leerlo desde un kernel", [&] {
        cudaMalloc(&gpu, sizeof(int));
        std::printf("\n");
        // region: en-un-kernel
        leer<<<1, 1>>>(de_nadie, gpu);
        contar("    al lanzarlo", cudaGetLastError());
        contar("    al esperar a que acabe", cudaDeviceSynchronize());
        contar("    en la llamada siguiente", cudaMalloc(&otra, sizeof(int)));
        // endregion
    });

    std::printf("\nsoltando cada uno con la función del otro\n");
    probar("  cudaFree, uno de malloc", [&] {
        cudaMalloc(&gpu, sizeof(int));
        contar(cudaFree(std::malloc(sizeof(int))));
    });
    probar("  free, uno de cudaMalloc", [&] {
        cudaMalloc(&gpu, sizeof(int));
        std::free(gpu);
        std::printf("no pasa nada\n");
    });
}
