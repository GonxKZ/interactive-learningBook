// region: kernel
__global__ void suma(const float* a, const float* b, float* c, int n) {
    int i = blockIdx.x * blockDim.x + threadIdx.x;
    if (i < n) c[i] = a[i] + b[i];
}
// endregion

// region: lanza
void lanza(const float* a, const float* b, float* c, int n) {
    suma<<<(n + 255) / 256, 256>>>(a, b, c, n);
}
// endregion
