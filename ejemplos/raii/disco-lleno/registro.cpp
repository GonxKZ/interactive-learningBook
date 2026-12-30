#include <cerrno>
#include <print>
#include <system_error>
#include <fcntl.h>
#include <unistd.h>

// region: registro
class Registro {
public:
    explicit Registro(const char* ruta) : numero_{open(ruta, O_WRONLY | O_CREAT, 0644)} {
        if (numero_ == -1) throw std::system_error{errno, std::generic_category(), ruta};
    }
    Registro(const Registro&) = delete;
    Registro& operator=(const Registro&) = delete;

    // Lo llama quien quiere enterarse.
    void cerrar() {
        const int numero = numero_;
        numero_ = -1;
        if (close(numero) == -1) throw std::system_error{errno, std::generic_category(), "close"};
    }

    // Por si nadie ha llamado a cerrar. Aquí ya no se puede avisar.
    ~Registro() {
        if (numero_ != -1) close(numero_);
    }

private:
    int numero_;
};
// endregion

int main() {
    Registro uno{"uno.log"}, dos{"dos.log"};
    uno.cerrar();
    std::println("uno cerrado a tiempo, dos lo cierra su destructor");
}
