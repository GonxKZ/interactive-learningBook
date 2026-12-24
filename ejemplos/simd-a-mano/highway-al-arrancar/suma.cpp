#undef HWY_TARGET_INCLUDE
#define HWY_TARGET_INCLUDE "suma.cpp"
#include <hwy/foreach_target.h>
#include <hwy/highway.h>

// region: por-procesador
HWY_BEFORE_NAMESPACE();
namespace HWY_NAMESPACE {
namespace hn = hwy::HWY_NAMESPACE;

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

int carriles() { return hn::Lanes(hn::ScalableTag<float>()); }

}  // namespace HWY_NAMESPACE
HWY_AFTER_NAMESPACE();
// endregion

#if HWY_ONCE
#include "medir.hpp"
#include <cstdio>
#include <random>

// region: elegir
HWY_EXPORT(suma);
HWY_EXPORT(carriles);

float suma(const float* v, int n) { return HWY_DYNAMIC_DISPATCH(suma)(v, n); }
// endregion

int main() {
    fijar();
    static float v[4096];
    std::mt19937 azar(1);
    std::uniform_real_distribution<float> entre(0, 1);
    for (float& x : v) x = entre(azar);
    for (auto cual : hwy::SupportedAndGeneratedTargets()) {
        hwy::SetSupportedTargetsForTest(cual);
        const double tarda = por_vuelta(4095, [&] { return suma(v, 4095); });
        std::printf("%-10s %2d carriles   %.2f ciclos por número   suma %.4f\n", hwy::TargetName(cual), HWY_DYNAMIC_DISPATCH(carriles)(), tarda, suma(v, 4095));
    }
    hwy::SetSupportedTargetsForTest(0);
    const auto valen = hwy::SupportedTargets() & HWY_TARGETS;
    std::printf("la que elige: %s\n", hwy::TargetName(valen & -valen));
}
#endif
