#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <string>
#include <unordered_map>
#include <vector>

#include "ciclos.h"

static std::string a, b;

// region: con-hash
static std::unordered_map<uint64_t, int> sabidas;

static int con_hash(int i, int j) {
    if (i == 0 || j == 0)
        return i + j;
    uint64_t clave = uint64_t(i) << 32 | uint32_t(j);
    if (auto esta = sabidas.find(clave); esta != sabidas.end())
        return esta->second;
    int d = std::min({con_hash(i - 1, j) + 1, con_hash(i, j - 1) + 1,
                      con_hash(i - 1, j - 1) + (a[i - 1] != b[j - 1])});
    sabidas.emplace(clave, d);
    return d;
}
// endregion

// region: con-casillas
static std::vector<int> casillas; // -1 si aún no se sabe

static int con_casillas(int i, int j) {
    if (i == 0 || j == 0)
        return i + j;
    int &esta = casillas[i * (b.size() + 1) + j];
    if (esta < 0)
        esta = std::min({con_casillas(i - 1, j) + 1,
                         con_casillas(i, j - 1) + 1,
                         con_casillas(i - 1, j - 1)
                             + (a[i - 1] != b[j - 1])});
    return esta;
}
// endregion

// region: dos-filas
static int dos_filas() {
    size_t n = a.size(), m = b.size();
    std::vector<int> antes(m + 1), ahora(m + 1);
    for (size_t j = 0; j <= m; j++)
        antes[j] = j;
    for (size_t i = 1; i <= n; i++) {
        ahora[0] = i;
        for (size_t j = 1; j <= m; j++)
            ahora[j] = std::min({antes[j] + 1, ahora[j - 1] + 1,
                                 antes[j - 1] + (a[i - 1] != b[j - 1])});
        std::swap(antes, ahora);
    }
    return antes[m];
}
// endregion

// region: diagonales
// Las casillas con el mismo i + j. Ninguna necesita a otra de las suyas,
// solo a las de las dos diagonales de antes.
static int diagonales() {
    int n = a.size(), m = b.size();
    std::vector<int> x(a.begin(), a.end()), y(b.rbegin(), b.rend());
    std::vector<int> dos(n + 1), una(n + 1), esta(n + 1);
    for (int s = 0; s <= n + m; s++) {
        int desde = std::max(0, s - m), hasta = std::min(n, s);
        if (desde == 0)
            esta[0] = s;
        if (hasta == s)
            esta[s] = s;
        const int *letra = y.data() + (m - s); // b[s - i - 1] es letra[i]
        int fin = hasta == s ? s - 1 : hasta;
#pragma GCC ivdep
        for (int i = std::max(1, desde); i <= fin; i++)
            esta[i] = std::min({una[i - 1] + 1, una[i] + 1,
                                dos[i - 1] + (x[i - 1] != letra[i])});
        std::swap(dos, una);
        std::swap(una, esta);
    }
    return una[n];
}
// endregion

template <class Cuenta>
static void mide(const char *nombre, int veces, Cuenta cuenta) {
    double menor = 1e18;
    int sale = 0;
    for (int vez = 0; vez < veces; vez++) {
        double antes = nanosegundos();
        sale = cuenta();
        menor = std::min(menor, nanosegundos() - antes);
    }
    printf("%-28s %6d %10.1f\n", nombre, sale,
           menor / un_ciclo() / a.size() / b.size());
}

int main() {
    srand(23);
    for (int i = 0; i < 2000; i++) {
        a += "ACGT"[rand() % 4];
        b += "ACGT"[rand() % 4];
    }
    printf("%-28s %6s %10s\n", "", "cambios", "ciclos por casilla");
    mide("recordando, tabla hash", 5, [] {
        sabidas.clear();
        return con_hash(a.size(), b.size());
    });
    mide("recordando, un array", 10, [] {
        casillas.assign((a.size() + 1) * (b.size() + 1), -1);
        return con_casillas(a.size(), b.size());
    });
    mide("por filas", 30, dos_filas);
    mide("por diagonales", 30, diagonales);
}
