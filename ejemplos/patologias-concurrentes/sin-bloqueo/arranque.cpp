// Un objeto que lanza un hilo al construirse. El hilo usa un campo que
// quizá no está puesto todavía.
#include <print>
#include <thread>

// region: servicio
class Servicio {
    std::jthread hilo;
    int puerto;

  public:
    explicit Servicio(int suyo)
        : hilo{[this] { std::println("escucho en el {}", puerto); }},
          puerto{suyo} {}
};
// endregion

int main() {
    Servicio correo{25};
}
