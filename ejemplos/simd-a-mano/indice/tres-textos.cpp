#include "fase.hpp"
#include "medir.hpp"
#include <cstdio>
#include <cstdlib>
#include <random>
#include <string>
#include <vector>

// region: de-un-trozo-al-siguiente
// Lo que un trozo le deja al siguiente. Son una cadena sin cerrar y una barra en el último byte.
struct Queda { Marcas cadena = 0, barra = 0; };

inline Marcas un_trozo(const char* v, Queda& queda) {
    const __m512i bytes = _mm512_loadu_si512(v);
    const Marcas barras = iguales(bytes, '\\');
    const Marcas letras = escapados(barras & ~queda.barra) | queda.barra;
    const Marcas comillas = iguales(bytes, '"') & ~letras;
    const Marcas dentro = dentro_de_comillas(comillas) ^ queda.cadena;
    queda = {.cadena = Marcas(std::int64_t(dentro) >> 63), .barra = (barras & ~letras) >> 63};
    return (estructurales(bytes) & ~dentro) | comillas;
}
// endregion

[[gnu::noinline]] int mascaras(const char* v, int trozos, Marcas* sale) {
    Queda queda;
    for (int t = 0; t < trozos; ++t) sale[t] = un_trozo(v + 64 * t, queda);
    return trozos;
}

[[gnu::noinline]] int sitios(const Marcas* marcas, int trozos, int* sale) {
    int cuantos = 0;
    for (int t = 0; t < trozos; ++t) cuantos += posiciones(marcas[t], 64 * t, sale + cuantos);
    return cuantos;
}

// region: letra-a-letra
[[gnu::noinline]] int letra_a_letra(const char* v, int n, int* sale) {
    int cuantos = 0;
    bool dentro = false;
    for (int i = 0; i < n; ++i)
        if (dentro) {
            if (v[i] == '\\') ++i;
            else if (v[i] == '"') { sale[cuantos++] = i; dentro = false; }
        } else switch (v[i]) {
            case '"': dentro = true; [[fallthrough]];
            case '{': case '}': case '[': case ']': case ':': case ',': sale[cuantos++] = i;
        }
    return cuantos;
}
// endregion

std::mt19937 azar(1);

// Muchas comillas y muchas barras, y las barras solo dentro de las cadenas, como en un JSON.
std::string enredo(int n) {
    std::string t;
    bool dentro = false;
    while (int(t.size()) < n) {
        const char c = dentro ? "\\\\\\\"\"a{,"[azar() % 8] : "\"\"{}[]:, 1"[azar() % 10];
        t += c;
        if (dentro && c == '\\') t += "\\\"n"[azar() % 3];
        else if (c == '"') dentro = !dentro;
    }
    return t;
}

int main() {
    fijar();
    constexpr int trozos = 4096, n = 64 * trozos;  // con menos texto, el procesador se lo aprende
    std::vector<Marcas> marcas(trozos);
    std::vector<int> a(n), b(n);
    // Los sitios que salen de las dos maneras tienen que ser los mismos.
    const auto cuantos_hay = [&](const std::string& t, int cuantos_trozos) {
        mascaras(t.data(), cuantos_trozos, marcas.data());
        const int x = sitios(marcas.data(), cuantos_trozos, a.data());
        const int y = letra_a_letra(t.data(), 64 * cuantos_trozos, b.data());
        if (x != y || !std::equal(a.begin(), a.begin() + x, b.begin())) std::abort();
        return x;
    };
    for (int i = 0; i < 64; ++i) if (escapados(Marcas{1} << i) != Marcas{1} << i << 1) std::abort();
    for (int vez = 0; vez < 100000; ++vez) cuantos_hay(enredo(256), 4);
    std::printf("100000 textos enredados, y salen los mismos sitios que letra a letra\n\n");

    std::string json = "[", cadena = "{\"texto\":\"", con_saltos = cadena;
    while (int(json.size()) < n) {
        json += "{\"id\":" + std::to_string(azar() % 100000) + ",\"nombre\":\"";
        for (int letras = 3 + azar() % 9; letras > 0; --letras) json += char('a' + azar() % 26);
        json += "\",\"pos\":[" + std::to_string(azar() % 1000) + "," + std::to_string(azar() % 1000) + "]},";
    }
    while (int(cadena.size()) < n) cadena += char('a' + azar() % 26);
    while (int(con_saltos.size()) < n) con_saltos += azar() % 12 == 0 ? "\\n" : std::string(1, char('a' + azar() % 26));
    std::printf("ciclos por trozo    sitios   máscaras   sacarlos   letra a letra\n");
    const auto fila = [&](const char* titulo, const std::string& t) {
        const double hay = double(cuantos_hay(t, trozos)) / trozos;
        const double lo_primero = por_vuelta(trozos, [&] { return mascaras(t.data(), trozos, marcas.data()); });
        const double lo_segundo = por_vuelta(trozos, [&] { return sitios(marcas.data(), trozos, a.data()); });
        const double el_otro = por_vuelta(trozos, [&] { return letra_a_letra(t.data(), n, b.data()); });
        std::printf("%-20s %5.1f %10.1f %10.1f %15.1f\n", titulo, hay, lo_primero, lo_segundo, el_otro);
    };
    fila("el JSON de antes", json);
    fila("una cadena larga", cadena);
    fila("la misma, con \\n", con_saltos);
}
