/* Dos iguales que el compilador de C no acepta, y uno muy parecido que sí. */
struct tres { int casillas[3]; };

int main(void) {
    int a[3] = {1, 2, 3}, b[3];
    int m = 5;
    b = a;
    m = "seis";

    struct tres c = {{1, 2, 3}};
    struct tres d = c;
    return d.casillas[0] + m;
}
