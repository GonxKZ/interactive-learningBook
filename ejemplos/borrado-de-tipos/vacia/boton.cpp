#include <functional>
#include <print>

struct Boton {
    std::function<void()> al_pulsar;
    void pulsar() {
        if (al_pulsar) al_pulsar();
    }
};

int main() {
    Boton guardar;
    guardar.pulsar();
    guardar.al_pulsar = [] { std::println("guardado"); };
    guardar.pulsar();
    guardar.al_pulsar = nullptr;
    try {
        guardar.al_pulsar();
    } catch (std::bad_function_call const& e) {
        std::println("{}", e.what());
    }
}
