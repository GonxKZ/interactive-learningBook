// Un contador por hilo. El primero sigue siendo el de antes.
int pasos_dados[4] = {1, 1, 1, 1};

void cuenta(void) {
    pasos_dados[0]++;
}
