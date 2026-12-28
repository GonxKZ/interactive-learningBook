#include <cstdio>
#include <cstdlib>
#include <cuda.h>
#include <fstream>
#include <nvrtc.h>
#include <string>
#include <vector>

// region: fuente
const char *fuente = R"(
extern "C" __global__ void polinomio(float *x, int n) {
    constexpr float c[] = {COEFICIENTES};
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i >= n) return;
    float suma = 0;
    for (float uno : c) suma = suma * x[i] + uno;
    x[i] = suma;
}
)";
// endregion

// region: compila
nvrtcProgram compila(const std::string &coeficientes) {
    nvrtcProgram programa;
    nvrtcCreateProgram(&programa, fuente, "polinomio.cu", 0, nullptr, nullptr);
    std::string define = "-DCOEFICIENTES=" + coeficientes;
    const char *opciones[] = {"-arch=sm_89", "-std=c++20", define.c_str()};
    if (nvrtcCompileProgram(programa, 3, opciones) != NVRTC_SUCCESS) {
        std::size_t largo;
        nvrtcGetProgramLogSize(programa, &largo);
        std::string quejas(largo, '\0');
        nvrtcGetProgramLog(programa, quejas.data());
        std::printf("%s\n", quejas.c_str());
        std::exit(1);
    }
    return programa;
}
// endregion

const char *carga(const std::vector<char> &codigo, CUmodule *modulo) {
    const char *nombre;
    cuGetErrorName(cuModuleLoadData(modulo, codigo.data()), &nombre);
    return nombre;
}

int main(int, char **argumentos) {
    CUdevice gpu;
    CUcontext contexto;
    cuInit(0);
    cuDeviceGet(&gpu, 0);
    cuCtxCreate(&contexto, nullptr, 0, gpu);

    nvrtcProgram programa = compila(argumentos[1]);
    std::size_t largo;
    CUmodule modulo;

    // region: ptx
    nvrtcGetPTXSize(programa, &largo);
    std::vector<char> ptx(largo);
    nvrtcGetPTX(programa, ptx.data());
    std::printf("PTX:   %s\n", carga(ptx, &modulo));
    // endregion

    // region: cubin
    nvrtcGetCUBINSize(programa, &largo);
    std::vector<char> cubin(largo);
    nvrtcGetCUBIN(programa, cubin.data());
    std::printf("cubin: %s\n", carga(cubin, &modulo));
    // endregion
    std::ofstream("polinomio.cubin", std::ios::binary).write(cubin.data(), largo);

    // region: lanza
    float x[4] = {0, 1, 2, 3};
    int n = 4;
    CUfunction polinomio;
    CUdeviceptr en_la_gpu;
    cuModuleGetFunction(&polinomio, modulo, "polinomio");
    cuMemAlloc(&en_la_gpu, sizeof x);
    cuMemcpyHtoD(en_la_gpu, x, sizeof x);
    void *parametros[] = {&en_la_gpu, &n};
    cuLaunchKernel(polinomio, 1, 1, 1, 4, 1, 1, 0, nullptr, parametros, nullptr);
    cuMemcpyDtoH(x, en_la_gpu, sizeof x);
    // endregion
    for (float uno : x) std::printf("%g ", uno);
    std::printf("\n");
}
