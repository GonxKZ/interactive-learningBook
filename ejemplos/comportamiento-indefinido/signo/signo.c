const char *signo(void) {
    char letra = '\xf1';
    return letra < 0 ? "char lleva signo" : "char no lleva signo";
}
