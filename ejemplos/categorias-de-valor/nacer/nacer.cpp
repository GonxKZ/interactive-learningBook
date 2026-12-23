#include <iostream>

// region: testigo
struct Testigo {
    int valor = 7;
    Testigo() { std::cout << "  nace\n"; }
    ~Testigo() { std::cout << "  muere\n"; }
    Testigo(const Testigo&) = delete;
};

Testigo crear() { return Testigo{}; }
// endregion

int main() {
    // region: usos
    std::cout << "una variable\n";
    Testigo a = crear();

    std::cout << "una llamada suelta\n";
    crear();

    std::cout << "un miembro\n";
    int v = crear().valor;

    std::cout << "una referencia\n";
    const Testigo& r = crear();

    std::cout << "solo su tipo\n";
    using T = decltype(crear());
    // endregion
    static_assert(sizeof(T) == sizeof a);
    std::cout << "se acaba main, con " << v + r.valor << '\n';
}
