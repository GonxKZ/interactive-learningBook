#include <print>

class Tramo {
public:
    Tramo(int inicio, int largo)
        : inicio_{inicio}, fin_{inicio_ + largo} {}
    int fin() const { return fin_; }

private:
    int fin_;
    int inicio_;
};

int main() {
    Tramo t{100, 5};
    std::println("acaba en {}", t.fin());
}
