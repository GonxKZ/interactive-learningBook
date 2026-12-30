#include "medir.hpp"
#include "sumas.hpp"
#include <cstdio>
#include <cstring>
#include <vector>

int main(int cuantos, char** argumentos) {
    fijar();
    const char* cual = cuantos > 1 ? argumentos[1] : "double";
    std::vector<double> v(4096, 3.0);
    std::vector<int> w(4096, 3);
    double sale = 0;
    if (std::strcmp(cual, "double") == 0) sale = por_vuelta(4096, [&] { return suma(v.data(), 4096); });
    if (std::strcmp(cual, "int") == 0) sale = por_vuelta(4096, [&] { return suma(w.data(), 4096); });
    if (std::strcmp(cual, "windows") == 0) sale = por_vuelta(4096, [&] { return suma_en_windows(v.data(), 4096); });
    std::printf("%.1f ciclos por vuelta\n", sale);
}
