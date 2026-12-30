#include <bit>
#include <cstdint>
#include <cstring>
#include <expected>
#include <fstream>
#include <iterator>
#include <print>
#include <span>
#include <string>
#include <vector>

static_assert(std::endian::native == std::endian::little);

using Bytes = std::span<const char>;

std::uint32_t entero(Bytes b, std::size_t sitio) {
    std::uint32_t n;
    std::memcpy(&n, b.data() + sitio, sizeof n);
    return n;
}

struct Trozo {
    std::size_t sitio;
    std::string tipo;
    Bytes datos;
};

// region: leer
std::expected<std::vector<Trozo>, std::string> trozos(Bytes todo) {
    if (todo.size() < 12 || entero(todo, 0) != 0x46546C67)
        return std::unexpected("no es un GLB");
    if (entero(todo, 4) != 2) return std::unexpected("no es la versión 2");
    if (entero(todo, 8) != todo.size())
        return std::unexpected("no mide lo que dice");
    std::vector<Trozo> v;
    Bytes queda = todo.subspan(12);
    while (!queda.empty()) {
        if (queda.size() < 8) return std::unexpected("trozo a medias");
        const std::uint32_t largo = entero(queda, 0);
        if (largo % 4 != 0 || largo > queda.size() - 8)
            return std::unexpected("un trozo dice que mide " +
                                   std::to_string(largo));
        const std::string tipo(&queda[4], 4);
        if ((tipo == "JSON") != v.empty())
            return std::unexpected("el JSON va el primero, y solo hay uno");
        v.push_back({todo.size() - queda.size(), tipo,
                     queda.subspan(8, largo)});
        queda = queda.subspan(8 + largo);
    }
    if (v.empty()) return std::unexpected("no trae ningún trozo");
    return v;
}
// endregion

int main(int, char** argv) {
    std::ifstream archivo{argv[1], std::ios::binary};
    const std::vector<char> todo{std::istreambuf_iterator<char>{archivo}, {}};
    const auto v = trozos(todo);
    if (!v) {
        std::println("{}: {}", argv[1], v.error());
        if (todo.size() >= 16)
            std::println("  sumarle 8 con 32 bits da {}", 8 + entero(todo, 12));
        return 0;
    }
    std::println("{}: {} bytes", argv[1], todo.size());
    std::println("  0    cabecera, 12 bytes");
    for (const Trozo& t : *v)
        std::println("  {:<4} trozo {}, datos del {} al {}", t.sitio,
                     t.tipo.substr(0, t.tipo.find('\0')), t.sitio + 8,
                     t.sitio + 7 + t.datos.size());
}
