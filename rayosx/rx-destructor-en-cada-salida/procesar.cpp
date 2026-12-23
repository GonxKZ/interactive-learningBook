#include <fcntl.h>
#include <unistd.h>

class Descriptor {
public:
    explicit Descriptor(const char* ruta) : numero_{open(ruta, O_RDONLY)} {}
    ~Descriptor() { close(numero_); }
    int numero() const { return numero_; }

private:
    int numero_;
};

void avisar();

int procesar(const char* ruta) {
    Descriptor archivo{ruta};
    char letra;
    if (read(archivo.numero(), &letra, 1) != 1) return 1;
    if (letra != 'P') return 2;
    avisar();
    return 0;
}
