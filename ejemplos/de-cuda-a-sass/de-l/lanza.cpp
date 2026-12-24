#include <chrono>
#include <cstdio>
#include <cuda.h>
#include <fstream>
#include <iterator>
#include <string>

int main(int, char **argumentos) {
    CUdevice gpu;
    CUcontext contexto;
    cuInit(0);
    cuDeviceGet(&gpu, 0);
    cuCtxCreate(&contexto, nullptr, 0, gpu);
    std::ifstream archivo(argumentos[1]);
    std::string ptx{std::istreambuf_iterator<char>(archivo), {}};

    // region: carga
    CUmodule modulo;
    auto antes = std::chrono::steady_clock::now();
    CUresult error = cuModuleLoadData(&modulo, ptx.c_str());
    std::chrono::duration<double, std::milli> tarda = std::chrono::steady_clock::now() - antes;
    // endregion
    if (error != CUDA_SUCCESS) return 1;

    // region: lanza
    long long a[] = {3, 9, -1, 40}, b[] = {8, 2, -5, 41};
    CUfunction mayores;
    CUdeviceptr as, bs;
    cuModuleGetFunction(&mayores, modulo, "mayores");
    cuMemAlloc(&as, sizeof a);
    cuMemAlloc(&bs, sizeof b);
    cuMemcpyHtoD(as, a, sizeof a);
    cuMemcpyHtoD(bs, b, sizeof b);
    void *parametros[] = {&as, &bs};
    cuLaunchKernel(mayores, 1, 1, 1, 4, 1, 1, 0, nullptr, parametros, nullptr);
    cuMemcpyDtoH(a, as, sizeof a);
    // endregion
    for (long long uno : a) std::printf("%lld ", uno);
    std::printf("\n");
    std::ofstream(argumentos[2]) << tarda.count() << '\n';
}
