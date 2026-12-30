#include <cstdio>

// region: para-cada
template <typename F>
__global__ void para_cada(int n, F f) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) f(i);
}
// endregion

int main() {
    float a[4] = {0, 1, 2, 3}, *v;
    cudaMalloc(&v, sizeof a);
    cudaMemcpy(v, a, sizeof a, cudaMemcpyHostToDevice);
    // region: uso
    float gravedad = 10, dt = 0.5f;
    para_cada<<<1, 256>>>(4, [=] __device__(int i) { v[i] -= gravedad * dt; });
    // endregion
    cudaMemcpy(a, v, sizeof a, cudaMemcpyDeviceToHost);
    std::printf("%g %g %g %g\n", a[0], a[1], a[2], a[3]);
}
