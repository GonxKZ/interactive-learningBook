// Un faro que avisa al nacer y al morir, ligado de todas las maneras del instrumento.
// Nadie lee un faro muerto: `mirar` pregunta si sigue encendido, y las luces son de todos.
#include <cstdio>
#include <vector>

bool encendido = false;
std::vector<int> const de_todos{1, 2};

struct Faro {
    int luz = 7;
    Faro() { encendido = true; std::printf(" nace"); }
    ~Faro() { encendido = false; std::printf(" muere"); }
    Faro(Faro const&) = delete;
    std::vector<int> const& luces() const { return de_todos; }
};
struct Caseta { Faro const& faro; };

Faro crear() { return {}; }
Faro const& la_misma(Faro const& f) { return f; }

template <class T>
void mirar(T const&) { std::printf(encendido ? " encendido" : " apagado"); }

int main() {
    std::printf("suelto:");
    { crear(); std::printf(" ;"); }
    std::printf(" }\ndirecta:");
    { Faro const& f = crear(); std::printf(" ;"); mirar(&f); }
    std::printf(" }\ncampo:");
    { int const& f = crear().luz; std::printf(" ;"); mirar(&f); }
    std::printf(" }\nfuncion:");
    { Faro const& f = la_misma(crear()); std::printf(" ;"); mirar(&f); }
    std::printf(" }\nllaves:");
    { Caseta f{crear()}; std::printf(" ;"); mirar(&f); }
    std::printf(" }\nparentesis:");
    { Caseta f(crear()); std::printf(" ;"); mirar(&f); }
    std::printf(" }\nnew:");
    { auto* f = new Caseta{crear()}; std::printf(" ;"); mirar(&f); delete f; }
    std::printf(" }\nvalor:");
    { Faro f = crear(); std::printf(" ;"); mirar(&f); }
    std::printf(" }\nbucle:");
    { for (int f : crear().luces()) mirar(f); }
    std::puts(" }");
}
