#include <functional>
#include <map>
#include <print>
#include <string>
#include <vector>

// Otro ordenador, que contesta a varias preguntas de una vez.
int viajes = 0;
std::map<std::string, int> pregunta(const std::vector<std::string>& que) {
    static const std::map<std::string, int> sabe{
        {"plazas", 500}, {"inscritos", 480}, {"en espera", 31}};
    ++viajes;
    std::print("  viaje {}:", viajes);
    std::map<std::string, int> r;
    for (const auto& q : que) {
        r[q] = sabe.at(q);
        std::print(" {}", q);
    }
    std::println("");
    return r;
}

// region: consulta
// Lo que hay que preguntar y qué hacer con las respuestas.
struct Consulta {
    std::vector<std::string> que;
    std::function<int(const std::map<std::string, int>&)> lee;

    int hazla() const { return lee(pregunta(que)); }
};

Consulta dato(std::string cual) {
    return {{cual}, [cual](const auto& r) { return r.at(cual); }};
}
// endregion

// region: junta
Consulta junta(auto f, Consulta a, Consulta b) {
    Consulta c{a.que, [=](const auto& r) { return f(a.lee(r), b.lee(r)); }};
    c.que.append_range(b.que);
    return c;  // y todavía no se ha preguntado nada
}
// endregion

// region: ata
int ata(const Consulta& a, auto sigue) {
    return sigue(a.hazla()).hazla();  // sin la respuesta no hay segunda
}
// endregion

int main() {
    // region: usa
    std::println("juntas");
    const auto quedan = junta([](int p, int i) { return p - i; },
                              dato("plazas"), dato("inscritos"));
    std::println("quedan {}", quedan.hazla());

    std::println("atada a la respuesta");
    const int n = ata(dato("inscritos"), [](int i) {
        return dato(i < 500 ? "en espera" : "plazas");
    });
    // endregion
    std::println("sale {}", n);
}
