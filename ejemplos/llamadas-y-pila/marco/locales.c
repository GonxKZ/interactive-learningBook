void rellena(char *texto);

int primera_letra(void) {
    char texto[40];
    rellena(texto);
    return texto[0];
}
