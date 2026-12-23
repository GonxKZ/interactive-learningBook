#include <vector>

// region: vector
__global__ void meter(std::vector<int> *v) { v->push_back(threadIdx.x); }
// endregion
