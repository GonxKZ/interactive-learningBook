#pragma once

// region: warp
__device__ int prefijos_del_warp(int x) {
    int carril = threadIdx.x % 32;
    for (int d = 1; d < 32; d *= 2) {
        int otra = __shfl_up_sync(0xffffffff, x, d);
        if (carril >= d) x += otra;
    }
    return x;
}
// endregion

// region: bloque
__device__ int prefijos_del_bloque(int x, int (&warps)[32]) {
    int carril = threadIdx.x % 32, warp = threadIdx.x / 32;
    int con_el_mio = prefijos_del_warp(x);
    if (carril == 31) warps[warp] = con_el_mio;
    __syncthreads();
    if (warp == 0) {
        int de_un_warp = carril < blockDim.x / 32 ? warps[carril] : 0;
        warps[carril] = prefijos_del_warp(de_un_warp) - de_un_warp;
    }
    __syncthreads();
    return warps[warp] + con_el_mio - x;
}
// endregion
