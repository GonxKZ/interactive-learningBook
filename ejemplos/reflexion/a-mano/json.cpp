#include <format>
#include <print>
#include <string>

// region: tipos
struct Punto {
    double x, y;
};
struct Particula {
    Punto donde;
    int vecinas;
    double masa;
};
// endregion

// region: json
std::string json(const Punto& p) {
    return std::format("{{\"x\": {}, \"y\": {}}}", p.x, p.y);
}
std::string json(const Particula& p) {
    return std::format("{{\"donde\": {}, \"vecinas\": {}, \"masa\": {}}}", json(p.donde), p.vecinas, p.masa);
}
// endregion

int main() { std::println("{}", json(Particula{{1, 2.5}, 7, 0.25})); }
