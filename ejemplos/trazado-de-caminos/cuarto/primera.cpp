// Un rayo por punto y ninguna luz. Cada canica se pinta según hacia dónde mira.
#include "canicas.hpp"

int main() {
    Imagen imagen;
    int dan = 0;
    // region: bucle
    for (int y = 0; y < imagen.alto; ++y)
        for (int x = 0; x < imagen.ancho; ++x) {
            const Rayo rayo = rayo_del_punto(x + 0.5F, y + 0.5F,
                                             imagen.ancho, imagen.alto);
            Impacto cerca;
            if (busca(rayo, 0, cerca)) {
                ++dan;
                // De cara al ojo, 1. De canto, 0.
                const float de_cara = -punto(cerca.normal, rayo.direccion);
                imagen.en(x, y) = Vec{1, 1, 1} * de_cara;
            }
        }
    // endregion
    ensenar(imagen, 0.9F);
    std::printf("%d rayos, %d dan en algo\n", imagen.ancho * imagen.alto, dan);

    // region: ppm
    std::FILE* archivo = std::fopen("primera.ppm", "wb");
    if (archivo == nullptr) return 1;
    std::fprintf(archivo, "P6\n%d %d\n255\n", imagen.ancho, imagen.alto);
    for (Vec c : imagen.puntos)
        for (float canal : {c.x, c.y, c.z}) {
            const float hasta_uno = std::min(canal, 1.0F);
            std::fputc(static_cast<int>(255.999F * hasta_uno), archivo);
        }
    std::fclose(archivo);
    // endregion
}
