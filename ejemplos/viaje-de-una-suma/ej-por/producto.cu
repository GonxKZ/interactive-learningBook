__global__ void producto(const float *x, float *s, int n) {
    float t = 1;
    for (int i = threadIdx.x; i < n; i *= blockDim.x)
        t *= x[i];
    s[threadIdx.x] = t;
}
