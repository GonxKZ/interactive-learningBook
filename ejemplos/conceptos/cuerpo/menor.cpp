#include <concepts>
#include <print>

template <std::equality_comparable T>
bool distintos(T const& a, T const& b) { return a < b || b < a; }

struct Justo {
    bool operator==(Justo const&) const = default;
};

#ifdef CON_ARQUETIPO
template bool distintos(Justo const&, Justo const&);
#endif

int main() { std::println("{}", distintos(1, 2)); }
