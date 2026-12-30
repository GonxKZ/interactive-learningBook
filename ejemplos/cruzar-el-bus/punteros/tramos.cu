#include <csignal>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <fstream>
#include <string>
#include <unistd.h>

/** Los permisos que tiene apuntados Linux para una dirección, leídos en el mapa del proceso. */
std::string permisos(const void *cual) {
    const auto buscada = reinterpret_cast<std::size_t>(cual);
    std::ifstream mapa("/proc/self/maps");
    for (std::string linea; std::getline(mapa, linea);) {
        std::size_t desde = 0, hasta = 0;
        char letras[5] = "";
        std::sscanf(linea.c_str(), "%zx-%zx %4s", &desde, &hasta, letras);
        if (desde <= buscada && buscada < hasta) return letras;
    }
    return "ninguno";
}

const char *de_quien(const int *puntero) {
    cudaPointerAttributes que;
    cudaPointerGetAttributes(&que, puntero);
    if (que.type == cudaMemoryTypeUnregistered) return "no es de CUDA";
    return que.type == cudaMemoryTypeHost ? "CPU, fijada" : "GPU";
}

void al_caer(int, siginfo_t *que, void *) {
    const char *motivo = que->si_code == SEGV_ACCERR ? "SEGV_ACCERR\n" : "SEGV_MAPERR\n";
    if (write(STDOUT_FILENO, motivo, std::strlen(motivo)) < 0) std::_Exit(1);
    std::_Exit(0);
}

int main() {
    int *corriente = static_cast<int *>(std::malloc(sizeof(int))), *fijada, *gpu;
    int *fijada_luego = static_cast<int *>(std::malloc(sizeof(int)));
    cudaMallocHost(&fijada, sizeof(int));
    cudaHostRegister(fijada_luego, sizeof(int), 0);
    cudaMalloc(&gpu, sizeof(int));

    std::printf("%-18s%-8s%-16s%s\n", "", "Linux", "CUDA", "CUDA, 4 bytes después");
    const auto preguntar = [](const char *nombre, const int *puntero) {
        // region: al-lado
        std::printf("%-18s%-8s%-16s%s\n", nombre, permisos(puntero).c_str(), de_quien(puntero), de_quien(puntero + 1));
        // endregion
    };
    preguntar("malloc", corriente);
    preguntar("cudaHostRegister", fijada_luego);
    preguntar("cudaMallocHost", fijada);
    preguntar("cudaMalloc", gpu);

    int llega = 0;
    // region: al-reves
    *corriente = 5;
    cudaMemcpy(gpu, corriente, sizeof(int), cudaMemcpyDeviceToHost);  // y va de la CPU a la GPU
    // endregion
    cudaMemcpy(&llega, gpu, sizeof(int), cudaMemcpyDefault);
    std::printf("\ncon el sentido al revés, a la GPU le llega un %d\n", llega);

    struct sigaction aviso {};
    aviso.sa_flags = SA_SIGINFO;
    aviso.sa_sigaction = al_caer;
    sigaction(SIGSEGV, &aviso, nullptr);
    std::printf("la CPU lee la dirección que ha dado cudaMalloc: ");
    std::fflush(stdout);
    std::printf("%d\n", *gpu);
}
