__global__ void suma(const float *x, float *s, int n) {
    float t = 0;
    for (int i = threadIdx.x; i < n; i += blockDim.x)
        t += x[i];
    s[threadIdx.x] = t;
}
