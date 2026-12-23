#include <algorithm>
#include <array>
#include <cstdio>
#include <typeinfo>
#include <vector>

constexpr int cuadrado(int n) { return n * n; }

// region: kernels
__global__ void kernel(int *x) {
#if CUAL == 1
    std::vector<int> v;
    v.push_back(7);
    x[0] = v[0];
#elif CUAL == 2
    if (x[0] != 3) throw 1;
    x[0] = 7;
#elif CUAL == 3
    x[0] = typeid(x[0]) == typeid(int) ? 7 : 0;
#elif CUAL == 4
    x[0] = cuadrado(x[0]) - x[1] - x[2];
#elif CUAL == 5
    std::array<int, 4> a{x[0], x[1], x[2], x[3]};
    std::sort(a.begin(), a.end());
    x[0] = a[3];
#endif
}
// endregion

int main() {
    int a[4] = {3, 1, 1, 7}, *x;
    cudaMalloc(&x, sizeof a);
    cudaMemcpy(x, a, sizeof a, cudaMemcpyHostToDevice);
    kernel<<<1, 1>>>(x);
    cudaMemcpy(a, x, sizeof a, cudaMemcpyDeviceToHost);
    std::printf("%s", a[0] == 7 ? "bien" : "mal");
}
