#define __global__ __attribute__((global))

__global__ void dobla(float *x) { x[__nvvm_read_ptx_sreg_tid_x()] *= 2; }
