#include <cstdio>

template <typename F>
__global__ void una_vez(F f) { f(); }

// region: mundo
struct Mundo {
    float gravedad = 10;

    void compara(void **x) {
        una_vez<<<1, 1>>>([=, this] __device__ { x[0] = const_cast<float *>(&gravedad); });
        una_vez<<<1, 1>>>([=, *this] __device__ { x[1] = const_cast<float *>(&gravedad); });
    }
};
// endregion

int main() {
    Mundo mundo;
    void **x, *donde[2];
    cudaMalloc(&x, sizeof donde);
    mundo.compara(x);
    cudaMemcpy(donde, x, sizeof donde, cudaMemcpyDeviceToHost);
    std::printf("con this:  %s\n", donde[0] == &mundo.gravedad ? "la gravedad de la CPU" : "una copia");
    std::printf("con *this: %s\n", donde[1] == &mundo.gravedad ? "la gravedad de la CPU" : "una copia");
}
