#include <array>
#include <bitset>
#include <csignal>
#include <cstdio>
#include <deque>
#include <expected>
#include <forward_list>
#include <list>
#include <memory>
#include <optional>
#include <span>
#include <string>
#include <valarray>
#include <vector>

#include "aparte.hpp"

volatile std::size_t n = 3;  // para que el compilador no sepa cuánto vale
volatile int leido;

const Caso casos[] = {
    // region: casos
    {"vector      v[3] de 3", [] { std::vector<int> v(3); leido = v[n]; }},
    {"vector      front() vacío", [] { std::vector<int> v; v.reserve(4); leido = v.front(); }},
    {"vector      pop_back() vacío", [] { std::vector<int> v; v.reserve(4); v.pop_back(); }},
    {"string      s[4] de 3", [] { std::string s("hoy"); leido = s[n + 1]; }},
    {"string_view s[3] de 3", [] { std::string_view s("hoy"); leido = s[n]; }},
    {"string_view quitar 4 de 3", [] { std::string_view s("hoy"); s.remove_prefix(n + 1); leido = s.size() > 9; }},
    {"array       a[3] de 3", [] { std::array<int, 3> a{}; leido = a[n]; }},
    {"span        s[3] de 3", [] { int a[4]{}; std::span<int> s(a, 3); leido = s[n]; }},
    {"span        first(4) de 3", [] { int a[4]{}; std::span<int> s(a, 3); leido = s.first(n + 1).size() > 9; }},
    {"deque       d[3] de 3", [] { std::deque<int> d(3); leido = d[n]; }},
    {"list        front() vacía", [] { std::list<int> l; leido = l.front(); }},
    {"optional    *o vacío", [] { std::optional<int> o; leido = *o; }},
    {"expected    *e con un error", [] { std::expected<int, int> e = std::unexpected(1); leido = *e; }},
    {"bitset      b[8] de 8", [] { std::bitset<8> b; leido = b[n + 5]; }},
    {"valarray    v[3] de 3", [] { std::valarray<int> v(3); leido = v[n]; }},
    {"shared_ptr  p[3] de 3", [] { std::shared_ptr<int[3]> p(new int[3]{}); leido = p[n]; }},
    // endregion
};

int main() { probar(casos, sizeof casos / sizeof *casos); }
