#include <cstdlib>
#include <print>
#include <stdexcept>
#include <string_view>

// El programa de `desenrollado` con una sola cosa cambiada, que se elige al ejecutarlo.
std::string_view caso;

struct Aviso {
    std::string_view nombre;
    explicit Aviso(std::string_view n) : nombre{n} {
        if (caso == "un-constructor-que-lanza" && nombre == "resumen")
            throw std::domain_error{"un resumen vacío"};
        std::println("nace {}", nombre);
    }
    ~Aviso() noexcept(false) {
        std::println("muere {}", nombre);
        if (caso == "un-destructor-que-lanza" && nombre == "rejilla")
            throw std::runtime_error{"no se ha podido cerrar"};
    }
};

void mover(double masa) {
    Aviso fuerza{"fuerza"};
    if (masa == 0) {
        if (caso == "con-return") return;
        if (caso == "con-exit") std::exit(0);
        if (caso == "sin-nadie-que-la-atienda") throw std::invalid_argument{"una partícula sin masa"};
        throw std::domain_error{"una partícula sin masa"};
    }
    Aviso aceleracion{"aceleración"};
}

void paso() {
    Aviso rejilla{"rejilla"};
    mover(caso == "sin-excepcion" || caso == "un-constructor-que-lanza" ? 2 : 0);
    Aviso resumen{"resumen"};
}

// region: en-medio
void paso_que_atiende() {
    Aviso rejilla{"rejilla"};
    try {
        mover(0);
    } catch (...) {
        std::println("paso la atiende");
    }
    Aviso resumen{"resumen"};
}

void paso_que_relanza() {
    Aviso rejilla{"rejilla"};
    try {
        mover(0);
    } catch (...) {
        std::println("paso la atiende y la deja seguir");
        throw;
    }
    Aviso resumen{"resumen"};
}

void paso_que_promete() noexcept {
    Aviso rejilla{"rejilla"};
    mover(0);
    Aviso resumen{"resumen"};
}
// endregion

void paso_con_un_puntero() {
    Aviso* rejilla = new Aviso{"rejilla"};
    mover(0);
    Aviso resumen{"resumen"};
    delete rejilla;
}

int main(int, char** argumentos) {
    caso = argumentos[1];
    Aviso ventana{"ventana"};
    try {
        Aviso simulacion{"simulación"};
        if (caso == "atender-en-medio") paso_que_atiende();
        else if (caso == "relanzar") paso_que_relanza();
        else if (caso == "noexcept-en-medio") paso_que_promete();
        else if (caso == "con-un-puntero") paso_con_un_puntero();
        else paso();
    } catch (const std::domain_error& e) {
        std::println("capturada: {}", e.what());
    }
}
