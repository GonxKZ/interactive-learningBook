// Todos los fotogramas posibles de hasta siete texturas, para ver en cuáles no
// se llega a lo mínimo. La primera la pinta el primer pase, la segunda el
// segundo, y así. Alguien las lee después, en cualquier pase.
#include <algorithm>
#include <format>
#include <functional>
#include <numeric>
#include <optional>
#include <print>
#include <span>
#include <string>
#include <string_view>
#include <utility>
#include <vector>

struct Textura {
    int nace, acaba, mide, sitio = 0;
};
using Fotograma = std::vector<Textura>;

bool coinciden(const Textura& a, const Textura& b) {
    return a.nace <= b.acaba && b.nace <= a.acaba;
}
int pases(const Fotograma& f) { return int(f.size()) + 1; }

// Lo que está vivo en el peor pase. Con menos no se puede.
int minimo(const Fotograma& f) {
    int mayor = 0;
    for (int p = 1; p <= pases(f); ++p) {
        int vivo = 0;
        for (const Textura& t : f)
            if (t.nace <= p && p <= t.acaba) vivo += t.mide;
        mayor = std::max(mayor, vivo);
    }
    return mayor;
}
int ocupa(const Fotograma& f) {
    int hasta = 0;
    for (const Textura& t : f) hasta = std::max(hasta, t.sitio + t.mide);
    return hasta;
}

// Cada una va al primer hueco que no use otra a la vez.
Fotograma reparte(Fotograma f, bool por_tamano) {
    std::vector<int> cola(f.size());
    std::iota(cola.begin(), cola.end(), 0);
    const auto mide = [&](int i) { return f[std::size_t(i)].mide; };
    if (por_tamano) std::ranges::stable_sort(cola, std::greater{}, mide);
    std::vector<int> puestas;  // ordenadas por su sitio
    const auto sitio = [&](int i) { return f[std::size_t(i)].sitio; };
    for (const int i : cola) {
        Textura& t = f[std::size_t(i)];
        for (const int j : puestas) {
            const Textura& otra = f[std::size_t(j)];
            if (!coinciden(t, otra)) continue;
            if (t.sitio + t.mide <= otra.sitio) break;
            t.sitio = std::max(t.sitio, otra.sitio + otra.mide);
        }
        puestas.insert(std::ranges::upper_bound(puestas, t.sitio, {}, sitio),
                       i);
    }
    return f;
}

// region: a-fondo
// Prueba cada textura en cada sitio, y vuelve atrás cuando no cabe.
bool cabe(Fotograma& f, std::size_t cual, int memoria) {
    if (cual == f.size()) return true;
    Textura& t = f[cual];
    const auto antes = std::span{f}.first(cual);
    for (t.sitio = 0; t.sitio + t.mide <= memoria; ++t.sitio) {
        const bool libre = std::ranges::none_of(antes, [&](auto& o) {
            return coinciden(t, o) && t.sitio < o.sitio + o.mide &&
                   o.sitio < t.sitio + t.mide;
        });
        if (libre && cabe(f, cual + 1, memoria)) return true;
    }
    return false;
}
// endregion
Fotograma a_fondo(Fotograma f) {
    for (int memoria = minimo(f); !cabe(f, 0, memoria);) ++memoria;
    return f;
}

void dibuja(std::string_view como, const Fotograma& f) {
    std::println("{} hacen falta {} MB, y a la vez nunca hay más de {}", como,
                 ocupa(f), minimo(f));
    for (int mb = ocupa(f) - 1; mb >= 0; --mb) {
        std::print("{} {} ", mb + 1 == ocupa(f) ? "MB  " : "    ", mb);
        for (int p = 1; p <= pases(f); ++p) {
            char letra = '.';
            for (std::size_t i = 0; i < f.size(); ++i)
                if (f[i].nace <= p && p <= f[i].acaba && f[i].sitio <= mb &&
                    mb < f[i].sitio + f[i].mide)
                    letra = char('A' + i);
            std::print(" {}", letra);
        }
        std::println("");
    }
    std::print("pase   ");
    for (int p = 1; p <= pases(f); ++p) std::print(" {}", p);
    std::println("");
}

// Llama a `mira` con cada fotograma de tantas texturas.
void todos(std::size_t cuantas, std::span<const int> tamanos, auto mira) {
    Fotograma f(cuantas);
    const auto sigue = [&](auto& yo, std::size_t i) -> void {
        if (i == cuantas) return mira(std::as_const(f));
        const int nace = int(i) + 1;
        for (int acaba = nace + 1; acaba <= pases(f); ++acaba)
            for (const int mide : tamanos) {
                f[i] = {nace, acaba, mide};
                yo(yo, i + 1);
            }
    };
    sigue(sigue, 0);
}

std::string con_espacios(int n) {
    std::string s = std::to_string(n);
    if (s.size() < 5) return s;
    for (std::size_t i = s.size(); i > 3;) s.insert(i -= 3, "\u202f");
    return s;
}

// Los MB de memoria que se guardan, sumando todos los pases.
int bulto(const Fotograma& f) {
    int suma = 0;
    for (const Textura& t : f) suma += t.mide * (t.acaba - t.nace + 1);
    return suma;
}

bool por_llegada_no(const Fotograma& f) {
    return ocupa(reparte(f, false)) > minimo(f);
}
bool por_tamano_no(const Fotograma& f) {
    return ocupa(reparte(f, true)) > minimo(f);
}
// Buscar a fondo es lento, y solo hace falta si las dos recetas fallan.
bool de_ninguna_manera(const Fotograma& f) {
    return por_llegada_no(f) && por_tamano_no(f) &&
           ocupa(a_fondo(f)) > minimo(f);
}

constexpr int DISTINTOS[]{1, 2, 4}, IGUALES[]{1};

// De los que no llegan, el que menos memoria guarda en total.
Fotograma el_menor(std::size_t cuantas, auto no_llega) {
    std::optional<Fotograma> menor;
    todos(cuantas, DISTINTOS, [&](const Fotograma& f) {
        if (no_llega(f) && (!menor || bulto(f) < bulto(*menor))) menor = f;
    });
    return menor.value();
}

void tabla() {
    std::println("{:<10}{:>12}{:>13}{:>12}{:>12}", "texturas", "fotogramas",
                 "por llegada", "por tamaño", "ni a fondo");
    for (std::size_t n = 2; n <= 7; ++n) {
        int cuantos = 0, uno = 0, dos = 0, ninguno = 0;
        todos(n, DISTINTOS, [&](const Fotograma& f) {
            ++cuantos;
            uno += por_llegada_no(f);
            dos += por_tamano_no(f);
            ninguno += de_ninguna_manera(f);
        });
        std::println("{:>8}{:>14}{:>13}{:>12}{:>12}", n, con_espacios(cuantos),
                     con_espacios(uno), con_espacios(dos), ninguno);
    }
}

void iguales() {
    int cuantos = 0, mal = 0;
    for (std::size_t n = 2; n <= 9; ++n)
        todos(n, IGUALES, [&](const Fotograma& f) {
            ++cuantos;
            mal += por_llegada_no(f);
        });
    std::println("todas del mismo tamaño: {} de {}", mal, con_espacios(cuantos));
}

int main(int cuantas, char** palabras) {
    const std::string_view que = cuantas > 1 ? palabras[1] : "";
    if (que == "tabla") tabla(), iguales();
    if (que == "pequenos") {
        dibuja("por llegada", reparte(el_menor(3, por_llegada_no), false));
        std::println("");
        dibuja("por tamaño", reparte(el_menor(4, por_tamano_no), true));
    }
    if (que == "a-fondo")
        dibuja("a fondo", a_fondo(el_menor(7, de_ninguna_manera)));
}
