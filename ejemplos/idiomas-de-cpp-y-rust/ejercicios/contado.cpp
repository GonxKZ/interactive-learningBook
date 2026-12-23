#include <print>

// region: contado
template <class T>
class Contado {
public:
    static int vivos() { return cuantos; }

protected:
    Contado() { ++cuantos; }
    Contado(const Contado&) { ++cuantos; }
    ~Contado() { --cuantos; }

private:
    static inline int cuantos = 0;
};

struct Chispa : Contado<Chispa> {};
struct Emisor : Contado<Emisor> {};
// endregion

namespace sin_plantilla {
// region: comun
class Contado {
public:
    static int vivos() { return cuantos; }

protected:
    Contado() { ++cuantos; }
    Contado(const Contado&) { ++cuantos; }
    ~Contado() { --cuantos; }

private:
    static inline int cuantos = 0;
};

struct Chispa : Contado {};
struct Emisor : Contado {};
// endregion
}  // namespace sin_plantilla

int main() {
    {
        const Chispa chispas[3];
        const Emisor emisor;
        std::println("con plantilla: {} chispas, {} emisor", Chispa::vivos(), Emisor::vivos());
    }
    const sin_plantilla::Chispa chispas[3];
    const sin_plantilla::Emisor emisor;
    std::println("sin ella: {} chispas, {} emisores", sin_plantilla::Chispa::vivos(),
                 sin_plantilla::Emisor::vivos());
}
