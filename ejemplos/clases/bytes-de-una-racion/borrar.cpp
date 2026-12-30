#include <cstring>

class Racion {
public:
    explicit Racion(int gramos) : gramos_{gramos} {}

private:
    int gramos_;
};

void borrar(Racion& una) {
    std::memset(&una, 0, sizeof una);
}
