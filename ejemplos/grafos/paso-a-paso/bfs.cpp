#include <cstdio>

int main() {
    const int inicio[] = {0, 3, 5, 5, 7, 9, 9};
    const int vecinos[] = {1, 3, 4, 2, 4, 0, 4, 5, 2};
    int lejos[] = {0, -1, -1, -1, -1, -1};
    int cola[6] = {0};
    int entran = 1;
    for (int sale = 0; sale < entran; ++sale) {
        const int v = cola[sale];
        for (int k = inicio[v]; k < inicio[v + 1]; ++k) {
            const int w = vecinos[k];
            if (lejos[w] == -1) {
                lejos[w] = lejos[v] + 1;
                cola[entran] = w;
                ++entran;
            }
        }
    }
    for (const int d : lejos) std::printf("%d ", d);
    std::puts("");
}
