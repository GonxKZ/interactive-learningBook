#include <algorithm>
#include <cstdio>
#include <string>
#include <string_view>
#include <vector>

long comparaciones = 0;

bool iguales(char a, char b) { return ++comparaciones, a == b; }

// region: zeta
// z[i]: cuántas letras desde la i son iguales que las del principio.
std::vector<int> zeta(std::string_view s) {
    const int n = static_cast<int>(s.size());
    std::vector<int> z(s.size());
    int desde = 0, hasta = 0;              // lo más a la derecha que ha coincidido
    for (int i = 1; i < n; ++i) {
        if (i < hasta) z[i] = std::min(z[i - desde], hasta - i);   // ya se sabe
        while (i + z[i] < n && iguales(s[z[i]], s[i + z[i]])) ++z[i];
        if (i + z[i] > hasta) desde = i, hasta = i + z[i];
    }
    return z;
}
// endregion

int main() {
    const std::string patron = "abacabab", texto = "abacabacababacabab";
    const std::string juntos = patron + "|" + texto;      // «|» no sale en ninguno
    const std::vector<int> z = zeta(juntos);
    for (const char c : juntos) std::printf("%2c", c);
    std::puts("");
    for (const int cuantas : z) std::printf("%2d", cuantas);
    std::puts("");
    for (std::size_t i = patron.size() + 1; i < juntos.size(); ++i)
        if (z[i] == std::ssize(patron)) std::printf("está en la posición %zu\n", i - patron.size() - 1);
    for (const std::string& s : {juntos, std::string(1000, 'a')}) {
        comparaciones = 0;
        zeta(s);
        std::printf("%zu letras, %ld comparaciones\n", s.size(), comparaciones);
    }
}
