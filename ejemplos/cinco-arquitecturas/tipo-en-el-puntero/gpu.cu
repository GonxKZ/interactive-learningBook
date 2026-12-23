#include "pecera.hpp"

// region: nucleo
__global__ void mueve_todas(const Particula* todas, int cuantas) {
    const int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < cuantas) todas[i].como_es(Mueve{1.0F / 128});
}
// endregion

template <class T>
T* a_la_gpu(const std::vector<T>& v) {
    T* alli;
    cudaMalloc(&alli, v.size() * sizeof(T));
    cudaMemcpy(alli, v.data(), v.size() * sizeof(T), cudaMemcpyHostToDevice);
    return alli;
}
template <class T>
void de_la_gpu(std::vector<T>& v, const T* alli) {
    cudaMemcpy(v.data(), alli, v.size() * sizeof(T), cudaMemcpyDeviceToHost);
}

int main() {
    Pecera p{10'000};
    Chispa* c = a_la_gpu(p.chispas);
    Humo* h = a_la_gpu(p.humos);
    Metralla* m = a_la_gpu(p.metrallas);
    const Particula* todas = a_la_gpu(p.punteros(c, h, m));
    for (int paso = 0; paso < 100; ++paso) mueve_todas<<<10'000 / 256 + 1, 256>>>(todas, 10'000);
    de_la_gpu(p.chispas, c), de_la_gpu(p.humos, h), de_la_gpu(p.metrallas, m);
    p.escribe();
}
