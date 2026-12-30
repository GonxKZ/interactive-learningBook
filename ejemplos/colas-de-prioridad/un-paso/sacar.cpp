#include <cstdio>
#include <utility>

int main() {
    // region: sacar
    int t[8] = {3, 7, 12, 18, 9, 40, 60, 31};
    int n = 8;

    int menor = t[0];
    t[0] = t[--n];
    int i = 0;
    while (2 * i + 1 < n) {
        int hijo = 2 * i + 1;
        if (hijo + 1 < n && t[hijo + 1] < t[hijo]) ++hijo;
        if (t[i] <= t[hijo]) break;
        std::swap(t[i], t[hijo]);
        i = hijo;
    }
    // endregion

#ifndef PASO_A_PASO
    std::printf("ha salido el %d, y quedan", menor);
    for (int k = 0; k < n; ++k) std::printf(" %d", t[k]);
    std::puts("");
#endif
}
