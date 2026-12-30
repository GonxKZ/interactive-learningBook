#include <cstdio>

// region: kernel
__global__ void mirar(cudaTextureObject_t rampa, const float *donde, float *sale) {
    int i = threadIdx.x;
    sale[i] = tex1D<float>(rampa, donde[i]);
}
// endregion

int main() {
    // region: crear
    const float valores[] = {0, 1};
    cudaArray_t array;
    cudaChannelFormatDesc de_float = cudaCreateChannelDesc<float>();
    cudaMallocArray(&array, &de_float, 2);
    cudaMemcpy2DToArray(array, 0, 0, valores, sizeof valores, sizeof valores, 1,
                        cudaMemcpyHostToDevice);
    cudaResourceDesc datos{};
    datos.resType = cudaResourceTypeArray;
    datos.res.array.array = array;
    cudaTextureDesc modo{};
    modo.filterMode = cudaFilterModeLinear;
    modo.addressMode[0] = cudaAddressModeClamp;
    cudaTextureObject_t rampa;
    cudaCreateTextureObject(&rampa, &datos, &modo, nullptr);
    // endregion

    const int CUANTOS = 8;
    const float partes[CUANTOS] = {-2, 0, 0.001f, 0.002f, 0.1f, 0.3f, 0.5f, 5};
    float aqui[CUANTOS], *donde, *sale;
    for (int k = 0; k < CUANTOS; ++k)
        aqui[k] = 0.5f + partes[k];
    cudaMalloc(&donde, sizeof aqui);
    cudaMalloc(&sale, sizeof aqui);
    cudaMemcpy(donde, aqui, sizeof aqui, cudaMemcpyHostToDevice);
    mirar<<<1, CUANTOS>>>(rampa, donde, sale);
    cudaMemcpy(aqui, sale, sizeof aqui, cudaMemcpyDeviceToHost);
    std::printf("  parte   textura        por 256\n");
    for (int k = 0; k < CUANTOS; ++k)
        std::printf("%7.3f   %.8f %8.2f\n", partes[k], aqui[k], aqui[k] * 256);
    cudaDestroyTextureObject(rampa);
    cudaFreeArray(array);
    cudaFree(donde);
    cudaFree(sale);
}
