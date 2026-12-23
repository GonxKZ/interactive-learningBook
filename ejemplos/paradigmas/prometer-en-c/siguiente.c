static const int pendientes[] = {3, -1, 4, -1, 5, -9, 2, -6};
static int cuantas = 0;

int siguiente(void) {
    return pendientes[cuantas++];
}
