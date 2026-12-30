#include "medir.hpp"
#include <cstdio>
#include <cstdlib>
#include <random>
#include <vector>
using Busca = int(const char*, int, char);
Busca byte_a_byte, de_ocho_en_ocho, con_memchr;
int main() {
    fijar();
    std::vector<char> v(4096);
    std::mt19937 azar(1);
    for (int vez = 0; vez < 100000; ++vez) {
        const int n = azar() % 40;
        for (int i = 0; i < n; ++i) v[i] = azar() % 4 + '`';
        if (de_ocho_en_ocho(v.data(), n, 'a') != byte_a_byte(v.data(), n, 'a')) std::abort();
    }
    std::printf("ciclos por byte    16    64  1024  4096\n");
    const auto fila = [&](const char* t, Busca* f) {
        std::printf("%-16s", t);
        for (int n : {16, 64, 1024, 4096}) {
            for (char& c : v) c = 'x';
            v[n - 1] = 'a';
            std::printf(" %5.2f", por_vuelta(n, [&] { return f(v.data(), n, 'a'); }));
        }
        std::printf("\n");
    };
    fila("byte a byte", byte_a_byte);
    fila("de ocho en ocho", de_ocho_en_ocho);
    fila("memchr", con_memchr);
}
