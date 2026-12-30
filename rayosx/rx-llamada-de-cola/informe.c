long contar_palabras(const char *texto);

extern char cartas[];

long leer_cartas(void) {
    return contar_palabras(cartas);
}
