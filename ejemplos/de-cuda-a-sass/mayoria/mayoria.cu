// region: en-cpp
__device__ unsigned mayoria(unsigned a, unsigned b, unsigned c) {
    return (a & b) | (b & c) | (a & c);
}
// endregion

// region: en-ptx
__device__ unsigned mayoria_a_mano(unsigned a, unsigned b, unsigned c) {
    unsigned d;
    asm("lop3.b32 %0, %1, %2, %3, 0xe8;" : "=r"(d) : "r"(a), "r"(b), "r"(c));
    return d;
}
// endregion

__global__ void con_cpp(unsigned *x) { x[0] = mayoria(x[1], x[2], x[3]); }

__global__ void con_ptx(unsigned *x) { x[0] = mayoria_a_mano(x[1], x[2], x[3]); }
