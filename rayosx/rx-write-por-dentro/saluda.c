long write(int donde, const void *que, unsigned long cuantos);

long saluda(void) {
    return write(1, "hola\n", 5);
}
