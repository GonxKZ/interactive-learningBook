#include <algorithm>
#include <cstdio>

// region: paso
__global__ void paso(const int *de, int *a) { a[threadIdx.x] = de[threadIdx.x] + 1; }
// endregion

int main() {
    int *este, *otro;
    cudaMalloc(&este, sizeof(int));
    cudaMalloc(&otro, sizeof(int));
    cudaStream_t cola;
    cudaStreamCreateWithFlags(&cola, cudaStreamNonBlocking);
    auto resultado = [&](const int *gpu) {
        int valor;
        cudaMemcpyAsync(&valor, gpu, sizeof(int), cudaMemcpyDeviceToHost, cola);
        cudaStreamSynchronize(cola);
        return valor;
    };
    auto a_cero = [&] { cudaMemsetAsync(este, 0, sizeof(int), cola), cudaMemsetAsync(otro, 0, sizeof(int), cola); };

    a_cero();
    // region: a-mano
    for (int p = 0; p < 10; ++p) {
        paso<<<1, 1, 0, cola>>>(este, otro);
        std::swap(este, otro);
    }
    // endregion
    std::printf("uno a uno:            %2d\n", resultado(este));

    cudaGraph_t dibujo;
    cudaGraphExec_t grafo;
    a_cero();
    // region: mal
    cudaStreamBeginCapture(cola, cudaStreamCaptureModeGlobal);
    paso<<<1, 1, 0, cola>>>(este, otro);
    cudaStreamEndCapture(cola, &dibujo);
    cudaGraphInstantiate(&grafo, dibujo, 0);
    for (int p = 0; p < 10; ++p) {
        cudaGraphLaunch(grafo, cola);
        std::swap(este, otro);
    }
    // endregion
    std::printf("grafo con un paso:    %2d\n", std::max(resultado(este), resultado(otro)));

    a_cero();
    // region: bien
    cudaStreamBeginCapture(cola, cudaStreamCaptureModeGlobal);
    paso<<<1, 1, 0, cola>>>(este, otro);
    paso<<<1, 1, 0, cola>>>(otro, este);
    cudaStreamEndCapture(cola, &dibujo);
    cudaGraphInstantiate(&grafo, dibujo, 0);
    for (int p = 0; p < 10; p += 2) cudaGraphLaunch(grafo, cola);
    // endregion
    std::printf("grafo con dos pasos:  %2d\n", resultado(este));
}
