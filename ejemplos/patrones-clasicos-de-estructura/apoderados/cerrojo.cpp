#include <format>
#include <print>
#include <string>
#include <vector>

struct Cerrojo {
    void lock() { std::println("  cierra"); }
    void unlock() { std::println("  abre"); }
};

// region: guardado
template <class T>
class Guardado {
    struct Paso {  // vive lo que dura la frase
        explicit Paso(Guardado& g) : de{g} { de.cerrojo.lock(); }
        ~Paso() { de.cerrojo.unlock(); }
        T* operator->() { return &de.dato; }
        Guardado& de;
    };
    T dato;
    Cerrojo cerrojo;

public:
    Paso operator->() { return Paso{*this}; }
};
// endregion

struct Mochila {
    void mete(const std::string& que) {
        std::println("  mete {}", que);
        cosas.push_back(que);
    }
    std::size_t cuantas() const { return cosas.size(); }
    std::vector<std::string> cosas;
};

int main() {
    // region: usa
    Guardado<Mochila> mochila;
    std::println("mochila->mete");
    mochila->mete("una llave");
    // endregion
    std::println("si hay menos de dos, mochila->mete");
    // region: hueco
    if (mochila->cuantas() < 2) mochila->mete("una cuerda");
    // endregion
    std::println("en una sola frase");
    // region: dos
    mochila->mete(std::format("la cosa {}", mochila->cuantas()));
    // endregion
}
