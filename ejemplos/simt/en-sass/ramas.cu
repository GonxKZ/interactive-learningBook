// region: largas
__global__ void largas(float *v) {
    int i = threadIdx.x;
    float x = v[i];
    if (i % 2 == 0) {
#pragma unroll 1
        for (int k = 0; k < 100000; ++k)
            x = x * 1.0001f + 0.5f;
    } else {
#pragma unroll 1
        for (int k = 0; k < 100000; ++k)
            x = x * 0.9999f - 0.5f;
    }
    v[i] = x;
}
// endregion

// region: cortas
__global__ void cortas(int *v) {
    int i = threadIdx.x;
    if (i % 2 == 0)
        v[i] = v[i] * 3;
    else
        v[i] = v[i] - 5;
}
// endregion
