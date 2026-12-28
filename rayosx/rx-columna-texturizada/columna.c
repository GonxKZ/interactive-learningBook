enum { ANCHO = 320 };

void columna(unsigned char *destino, const unsigned char *textura,
             const unsigned char *sombra, unsigned s, unsigned paso,
             int alto) {
    while (alto-- > 0) {
        *destino = sombra[textura[(s >> 16) % 128]];
        destino += ANCHO;
        s += paso;
    }
}
