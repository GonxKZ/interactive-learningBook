#include <algorithm>
#include <cstdio>
#include <fstream>
#include <iterator>
#include <string>

#include "sufijos.hpp"

int main() {
    std::ifstream archivo("libro.txt", std::ios::binary);
    const std::string libro{std::istreambuf_iterator<char>(archivo), {}};
    const auto sa = doblando(libro);
    // region: repetido
    const auto lcp = compartidas(libro, sa);
    const auto donde = std::max_element(lcp.begin(), lcp.end());
    const auto puesto = static_cast<std::size_t>(donde - lcp.begin());
    const std::string trozo = libro.substr(sa[puesto], *donde);
    // endregion
    std::printf("%u bytes, en %u y en %u:\n«%s»\n", *donde, sa[puesto - 1], sa[puesto], trozo.c_str());
    for (const std::uint32_t largo : {10, 20, 40}) {
        const auto cuantos = std::count_if(lcp.begin(), lcp.end(), [&](auto l) { return l >= largo; });
        std::printf("de cada 1000 trozos de %u bytes, repetidos %ld\n", largo, 1000 * cuantos / static_cast<long>(libro.size()));
    }
}
