#include <cooperative_groups.h>

// region: kernel
__global__ void __cluster_dims__(2) quien_soy(int* sale) {
    sale[blockIdx.x] = cooperative_groups::this_cluster().block_rank();
}
// endregion

int main() {}
