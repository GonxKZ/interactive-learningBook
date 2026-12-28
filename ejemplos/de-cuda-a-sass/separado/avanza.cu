extern __device__ float frena(float v);

__global__ void avanza(float *x, float *v, int n, float dt) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i >= n) return;
    v[i] = frena(v[i]);
    x[i] += v[i] * dt;
}
