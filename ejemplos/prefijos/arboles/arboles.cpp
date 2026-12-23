#include <cstdio>
#include <cstdlib>
#include <string>
#include <vector>

struct Cuenta {
    long sumas = 0;
    int pasos = 0;
};

void ensenar(const char *que, const std::vector<int> &v) {
    std::printf("%-14s", que);
    for (int x : v) std::printf("%4d", x);
    std::printf("\n");
}

// region: hillis
Cuenta hillis_y_steele(std::vector<int> v, bool contarlo) {
    const int n = v.size();
    Cuenta cuenta;
    v.insert(v.begin(), 0);  // para que cada uno reciba lo de los anteriores y no lo suyo
    v.pop_back();
    if (contarlo) ensenar("corridos uno", v);
    for (int d = 1; d < n; d *= 2) {
        const std::vector<int> antes = v;
        for (int i = d; i < n; i++) v[i] = antes[i] + antes[i - d], cuenta.sumas++;
        cuenta.pasos++;
        if (contarlo) ensenar(("a distancia " + std::to_string(d)).c_str(), v);
    }
    return cuenta;
}
// endregion

// region: blelloch
Cuenta blelloch(std::vector<int> v, bool contarlo) {
    const int n = v.size();
    Cuenta cuenta;
    if (contarlo) ensenar("los datos", v);
    for (int d = 1; d < n; d *= 2) {
        for (int i = d - 1; i + d < n; i += 2 * d) v[i + d] += v[i], cuenta.sumas++;
        cuenta.pasos++;
        if (contarlo) ensenar(("sube, " + std::to_string(d)).c_str(), v);
    }
    v[n - 1] = 0;
    if (contarlo) ensenar("un 0 arriba", v);
    for (int d = n / 2; d > 0; d /= 2) {
        for (int i = d - 1; i + d < n; i += 2 * d) {
            const int izquierda = v[i];
            v[i] = v[i + d];
            v[i + d] += izquierda, cuenta.sumas++;
        }
        cuenta.pasos++;
        if (contarlo) ensenar(("baja, " + std::to_string(d)).c_str(), v);
    }
    return cuenta;
}
// endregion

int main(int, char **argv) {
    const std::vector<int> ocho = {5, 2, 0, 9, 4, 4, 1, 6};
    switch (std::atoi(argv[1])) {
    case 1: hillis_y_steele(ocho, true); break;
    case 2: blelloch(ocho, true); break;
    case 3:
        std::printf("%9s %12s %21s %21s\n", "números", "uno por uno", "Hillis y Steele", "Blelloch");
        for (int n : {8, 32, 1024, 1 << 20}) {
            const Cuenta h = hillis_y_steele(std::vector<int>(n), false);
            const Cuenta b = blelloch(std::vector<int>(n), false);
            std::printf("%8d %12d %10ld en %2d pasos %10ld en %2d pasos\n", n, n - 1, h.sumas, h.pasos,
                        b.sumas, b.pasos);
        }
    }
}
