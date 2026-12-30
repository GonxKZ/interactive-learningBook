#include <algorithm>
#include <cmath>
#include <cstdio>
#include <vector>

void ver(const char* que, const std::vector<float>& v) {
    std::printf("%-12s", que);
    for (float x : v) std::printf(" %5.1f", x);
    std::puts("");
}

int main() {
    // region: abandonos
    const float abandono = std::nanf("");
    std::vector<float> minutos{52, 47, abandono, 61, 44, 58, abandono, 49, 41, 55};
    std::vector<float> otra = minutos;
    std::sort(minutos.begin(), minutos.end());
    std::sort(otra.begin(), otra.end(), [](float a, float b) { return std::strong_order(a, b) < 0; });
    // endregion
    ver("con <", minutos);
    ver("strong_order", otra);
}
