#include <functional>
#include <memory>
#include <print>
#include <utility>
#include <vector>

class Tarea {
    struct Concepto {
        virtual ~Concepto() = default;
        virtual void hacer() = 0;
    };
    template <typename F>
    struct Modelo final : Concepto {
        explicit Modelo(F f) : f(std::move(f)) {}
        void hacer() override { f(); }
        F f;
    };
    std::unique_ptr<Concepto> dentro_;

public:
    template <typename F>
    Tarea(F f) : dentro_(std::make_unique<Modelo<F>>(std::move(f))) {}
    void operator()() { dentro_->hacer(); }
};

int main() {
    std::vector<Tarea> cola;
    cola.push_back([] { std::println("sin nada"); });
    cola.push_back([n = std::make_unique<int>(7)] { std::println("{}", *n); });
    for (Tarea& t : cola) t();
}
