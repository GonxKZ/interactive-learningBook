__global__ void avanza(float *x, const float *v, int n, float dt) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) x[i] += v[i] * dt;
}
