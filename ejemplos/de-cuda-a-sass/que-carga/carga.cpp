#include <cstdio>
#include <cuda.h>
#include <fstream>
#include <iterator>
#include <string>

int main(int cuantos, char **nombres) {
    CUdevice gpu;
    CUcontext contexto;
    cuInit(0);
    cuDeviceGet(&gpu, 0);
    cuCtxCreate(&contexto, nullptr, 0, gpu);
    for (int i = 1; i < cuantos; ++i) {
        // region: carga
        std::ifstream archivo(nombres[i], std::ios::binary);
        std::string codigo{std::istreambuf_iterator<char>(archivo), {}};
        char quejas[2048] = "";
        CUjit_option opciones[] = {CU_JIT_ERROR_LOG_BUFFER, CU_JIT_ERROR_LOG_BUFFER_SIZE_BYTES};
        void *valores[] = {quejas, reinterpret_cast<void *>(sizeof quejas)};
        CUmodule modulo;
        CUresult error = cuModuleLoadDataEx(&modulo, codigo.c_str(), 2, opciones, valores);
        // endregion
        const char *nombre;
        cuGetErrorName(error, &nombre);
        std::printf("%-16s %3d %s\n", nombres[i], error, nombre);
        if (*quejas) std::printf("  %s\n", quejas);
    }
}
