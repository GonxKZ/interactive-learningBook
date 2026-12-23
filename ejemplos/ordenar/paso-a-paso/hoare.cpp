#include <cstdio>
#include <utility>

int main() {
    int v[] = {31, 7, 60, 28, 45, 12, 50, 3};
    const int pivote = v[3];
    int i = -1, j = 8;
    while (true) {
        do ++i;
        while (v[i] < pivote);
        do --j;
        while (pivote < v[j]);
        if (i >= j) break;
        std::swap(v[i], v[j]);
    }
    std::printf("hasta la casilla %d, ninguno pasa de %d:", j, pivote);
    for (int x : v) std::printf(" %d", x);
    std::puts("");
}
