#include <algorithm>
#include <cstdio>
#include <cstdlib>
#include <numeric>
#include <random>
#include <string_view>
#include <vector>

#include "particion.hpp"

int main(int, char** palabras) {
    const std::string_view manera = palabras[1], entrada = palabras[2];
    const int n = 1'000'000;
    std::vector<int> v(n);
    std::iota(v.begin(), v.end(), 0);
    std::mt19937 azar(3);
    if (entrada == "al-azar") std::shuffle(v.begin(), v.end(), azar);
    std::swap(v[n - 1], *std::find(v.begin(), v.end(), n / 2));
    if (manera == "nada") return v[azar() % n] == -1;
    const std::ptrdiff_t k = manera == "con" ? con_salto(v.data(), n) : sin_salto(v.data(), n);
    if (k != n / 2) std::abort();
}
