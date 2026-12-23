#pragma once
#include <cuda_runtime.h>

// region: philox
// Cuatro números al azar que solo dependen del turno y de la semilla.
__host__ __device__ inline uint4 philox(uint4 turno, uint2 semilla) {
    for (int ronda = 0; ronda < 10; ronda++) {
        const unsigned long long a = 0xD2511F53ull * turno.x;
        const unsigned long long b = 0xCD9E8D57ull * turno.z;
        turno = {unsigned(b >> 32) ^ turno.y ^ semilla.x, unsigned(b),
                 unsigned(a >> 32) ^ turno.w ^ semilla.y, unsigned(a)};
        semilla.x += 0x9E3779B9, semilla.y += 0xBB67AE85;
    }
    return turno;
}
// endregion
