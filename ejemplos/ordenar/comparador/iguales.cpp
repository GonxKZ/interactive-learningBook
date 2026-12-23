#include <algorithm>
#include <cstdio>
#include <vector>

int main() {
    // region: iguales
    std::vector<int> minutos(20, 47);
    std::sort(minutos.begin(), minutos.end(), [](int a, int b) { return a <= b; });
    // endregion
    std::puts("ha terminado");
}
