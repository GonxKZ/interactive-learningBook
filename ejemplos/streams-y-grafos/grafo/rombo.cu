#include <cstdio>
#include <vector>

__global__ void ocupar(long long ciclos) {
    for (long long antes = clock64(); clock64() - antes < ciclos;) {}
}

int main() {
    cudaStream_t uno, otro;
    cudaStreamCreateWithFlags(&uno, cudaStreamNonBlocking);
    cudaStreamCreateWithFlags(&otro, cudaStreamNonBlocking);
    cudaEvent_t preparado, acabado;
    cudaEventCreate(&preparado);
    cudaEventCreate(&acabado);
    cudaGraph_t dibujo;
    const long long CICLOS = 1'000;
    // region: rombo
    cudaStreamBeginCapture(uno, cudaStreamCaptureModeGlobal);
    ocupar<<<1, 1, 0, uno>>>(CICLOS);
    cudaEventRecord(preparado, uno);
    cudaStreamWaitEvent(otro, preparado);
    ocupar<<<2, 1, 0, uno>>>(CICLOS);
    ocupar<<<3, 1, 0, otro>>>(CICLOS);
    cudaEventRecord(acabado, otro);
    cudaStreamWaitEvent(uno, acabado);
    ocupar<<<4, 1, 0, uno>>>(CICLOS);
    cudaStreamEndCapture(uno, &dibujo);
    // endregion
    size_t nodos, flechas;
    cudaGraphGetNodes(dibujo, nullptr, &nodos);
    cudaGraphGetEdges(dibujo, nullptr, nullptr, nullptr, &flechas);
    std::vector<cudaGraphNode_t> desde(flechas), hasta(flechas);
    cudaGraphGetEdges(dibujo, desde.data(), hasta.data(), nullptr, &flechas);
    std::printf("%zu nodos y %zu flechas\n", nodos, flechas);
    auto bloques = [](cudaGraphNode_t nodo) {
        cudaKernelNodeParams kernel;
        cudaGraphKernelNodeGetParams(nodo, &kernel);
        return kernel.gridDim.x;
    };
    for (size_t f = 0; f < flechas; ++f) std::printf("kernel %u -> kernel %u\n", bloques(desde[f]), bloques(hasta[f]));
}
