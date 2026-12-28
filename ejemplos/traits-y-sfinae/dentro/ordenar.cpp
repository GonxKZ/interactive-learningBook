#include <algorithm>
#include <list>

int main() {
    std::list notas{7, 9, 4};
#ifndef CONCEPTO
    std::sort(notas.begin(), notas.end());
#else
    std::ranges::sort(notas);
#endif
}
