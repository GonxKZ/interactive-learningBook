template <typename F>
__global__ void para_cada(int n, F f) {
    if (threadIdx.x < n) f(threadIdx.x);
}

void cae(float *v, int n) {
    float gravedad = 10;
    para_cada<<<1, 256>>>(n, [v, &gravedad] __device__(int i) { v[i] -= gravedad; });
}
