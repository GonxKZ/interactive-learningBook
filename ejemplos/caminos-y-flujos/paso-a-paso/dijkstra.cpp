#include <cstdio>

constexpr int N = 4, NUNCA = 1000;
const int KM[N][N]{{0, 7, 2, 0}, {0, 0, 0, 4}, {0, 3, 0, 9}, {0, 0, 0, 0}};

int main() {
    int lejos[N]{0, NUNCA, NUNCA, NUNCA};
    bool cerrado[N]{};
    for (int paso = 0; paso < N; ++paso) {
        int v = -1;
        for (int u = 0; u < N; ++u)
            if (!cerrado[u] && (v == -1 || lejos[u] < lejos[v])) v = u;
        cerrado[v] = true;
        for (int w = 0; w < N; ++w)
            if (KM[v][w] > 0 && lejos[v] + KM[v][w] < lejos[w]) lejos[w] = lejos[v] + KM[v][w];
    }
    std::printf("%d %d %d %d\n", lejos[0], lejos[1], lejos[2], lejos[3]);
}
