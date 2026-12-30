const size_t N = 4 << 20, BYTES = N * sizeof(float);  // 16 MiB

__global__ void doblar(float *x) {
    for (size_t i = blockIdx.x * blockDim.x + threadIdx.x; i < N; i += gridDim.x * blockDim.x) x[i] *= 2;
}

int main() {
    float *x;
    cudaMallocManaged(&x, BYTES);
    cudaMemAdvise(x, BYTES, cudaMemAdviseSetPreferredLocation, {cudaMemLocationTypeDevice, 0});
    doblar<<<288, 256>>>(x);  // nacen en la GPU
    cudaDeviceSynchronize();
    volatile float una;
    for (size_t i = 0; i < N; ++i) una = x[i];
}
