int uno = 1, otro = 2;

int* a = &uno;
int const* b = &uno;
int* const c = &uno;
int const* const d = &uno;

void probar() {
    a = &otro;
    b = &otro;
    c = &otro;  // no
    d = &otro;  // no

    *a = 30;
    *b = 30;  // no
    *c = 30;
    *d = 30;  // no
}
