#include "blelloch.cu"

template __global__ void blelloch<0>(const int *, int *);
template __global__ void blelloch<TESELA>(const int *, int *);
template __global__ void blelloch<32>(const int *, int *);
