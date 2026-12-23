#include <cstddef>
#include <new>
#include <string>

// region: crece
class Emisor {
public:
    Emisor();
    ~Emisor();

private:
    struct Dentro;
    alignas(8) std::byte sitio[16];
};

// En el .cpp, el día que las chispas llevan nombre:
struct Emisor::Dentro {
    double debe = 0;
    int vivas = 7;
    std::string nombre;
};

Emisor::Emisor() {
    static_assert(sizeof(Dentro) <= sizeof(sitio));
    static_assert(alignof(Dentro) <= 8);
    new (&sitio) Dentro;
}
// endregion
