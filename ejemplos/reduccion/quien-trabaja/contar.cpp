#include <algorithm>
#include <cstdio>

// region: versiones
// La palabra de s[] que cambia el hilo t con distancia d, o -1 si no le toca.
int version_1(int t, int d) { return t % (2 * d) == 0 ? t : -1; }
int version_2(int t, int d) { return 2 * d * t < 128 ? 2 * d * t : -1; }
int version_3(int t, int d) { return t < d ? t : -1; }
// endregion

int contar(int (*palabra)(int, int), int d) {
    int warps = 0, sumas = 0, pasadas = 0;
    for (int w = 0; w < 4; w++) {
        int en_el_banco[32] = {}, cola = 0;
        for (int carril = 0; carril < 32; carril++) {
            int p = palabra(32 * w + carril, d);
            if (p < 0) continue;
            sumas++;
            cola = std::max(cola, ++en_el_banco[p % 32]);
        }
        warps += cola > 0;
        pasadas += cola;
    }
    std::printf("%5d %6d %9d %8d\n", d, warps, sumas / warps, pasadas);
    return pasadas;
}

int main(int argc, char **argv) {
    int version = argc > 1 ? argv[1][0] - '0' : 1, total = 0;
    std::printf("    d  warps  carriles  pasadas\n");
    for (int vuelta = 0; vuelta < 7; vuelta++) {
        if (version == 1) total += contar(version_1, 1 << vuelta);
        if (version == 2) total += contar(version_2, 1 << vuelta);
        if (version == 3) total += contar(version_3, 64 >> vuelta);
    }
    std::printf("pasadas en total %14d\n", total);
}
