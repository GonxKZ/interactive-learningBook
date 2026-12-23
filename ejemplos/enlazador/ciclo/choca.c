float altura_del_suelo(void);

float choca(float y) {
    float suelo = altura_del_suelo();
    return y < suelo ? suelo : y;
}
