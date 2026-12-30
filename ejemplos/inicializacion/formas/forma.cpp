#include <cstdio>
#include <string>
#include <vector>

struct Punto { int x, y; };
using Texto = std::string;
using Lista = std::vector<int>;

void ver(int n) { std::printf("%d", n); }
void ver(Punto p) { std::printf("%d,%d", p.x, p.y); }
void ver(Texto const& t) { std::printf("\"%s\"", t.c_str()); }
void ver(Lista const& v) {
    if (v.empty()) std::printf("[]");
    else if (v.size() == 1) std::printf("[%d]", v[0]);
    else std::printf("%zu ceros", v.size());
}

#ifdef COMPROBAR
constexpr int leer(int n) { return n; }
constexpr int leer(Punto p) { return p.x + p.y; }
constexpr int leer(auto const&) { return 0; }
constexpr int prueba() { TIPO x FORMA; return leer(x); }
static_assert(prueba() == 0);
#endif

int main() {
    TIPO x FORMA;
    ver(x);
}
