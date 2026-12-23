#include <cstdio>

__global__ void ocupar(long long ciclos) {
    for (long long antes = clock64(); clock64() - antes < ciclos;) {}
}

int main() {
    cudaStream_t uno, otro;
    cudaStreamCreateWithFlags(&uno, cudaStreamNonBlocking);
    cudaStreamCreateWithFlags(&otro, cudaStreamNonBlocking);
    cudaEvent_t preparado;
    cudaEventCreate(&preparado);
    cudaGraph_t dibujo;
    const long long CICLOS = 1'000;
    // region: suelto
    cudaStreamBeginCapture(uno, cudaStreamCaptureModeGlobal);
    ocupar<<<1, 1, 0, uno>>>(CICLOS);
    cudaEventRecord(preparado, uno);
    cudaStreamWaitEvent(otro, preparado);
    ocupar<<<2, 1, 0, uno>>>(CICLOS);
    ocupar<<<3, 1, 0, otro>>>(CICLOS);
    const cudaError_t error = cudaStreamEndCapture(uno, &dibujo);
    // endregion
    std::printf("%s\n%s\n", cudaGetErrorName(error), cudaGetErrorString(error));
}
