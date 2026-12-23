// `total` se suma sin cerrojo. `saludos`, con él.
#include <mutex>
#include <thread>

std::mutex cerrojo;
int total = 0, saludos = 0;

void suma_y_saluda() {
    total++;
    std::scoped_lock cogido{cerrojo};
    saludos++;
}
void saluda_y_suma() {
    {
        std::scoped_lock cogido{cerrojo};
        saludos++;
    }
    total++;
}

int main() {
    std::jthread uno{suma_y_saluda};
    std::jthread otro{saluda_y_suma};
}
