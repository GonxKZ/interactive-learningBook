#include <cstddef>
#include <hwy/highway.h>
namespace hn = hwy::HWY_NAMESPACE;

// region: suma
float suma(const float* v, int n) {
    const hn::ScalableTag<float> forma;
    const int carriles = hn::Lanes(forma);
    auto totales = hn::Zero(forma);
    int i = 0;
    for (; i + carriles <= n; i += carriles)
        totales = hn::Add(totales, hn::LoadU(forma, v + i));
    totales = hn::Add(totales, hn::LoadN(forma, v + i, n - i));
    return hn::ReduceSum(forma, totales);
}
// endregion
