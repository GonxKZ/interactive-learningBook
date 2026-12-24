#include "materiales.hpp"
int main() {
    const Imagen mala = pinta(64, 0);
    const Imagen buena = pinta(64, 0.001F);
    ensenar(mala, 0.9F);
    std::printf("luz media desde 0: %.4f, desde 0,001: %.4f\n", luz_media(mala), luz_media(buena));
}
