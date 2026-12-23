/* Lo que tarda en firmar, en comprobar una firma y en calcular un código
 * de autenticación, con un mensaje de 64 bytes. De muchas tandas se queda
 * con la mejor, que es la que nadie ha interrumpido. */
#include <openssl/evp.h>
#include <openssl/rsa.h>
#include <stdio.h>
#include <stdlib.h>
#include <time.h>

enum { TANDAS = 400 };

static unsigned char mensaje[64] = "Paga diez euros a Ana";
static unsigned char clave[16] = "dieciseis bytes";
static unsigned char firma[512];
static size_t largo;

static void bien(int si) {
  if (si != 1) abort();
}

static double ahora(void) {
  struct timespec t;
  clock_gettime(CLOCK_MONOTONIC, &t);
  return (double)t.tv_sec * 1e6 + (double)t.tv_nsec / 1e3;
}

// region: tres
static void firmar(EVP_PKEY *par) {
  EVP_MD_CTX *c = EVP_MD_CTX_new();
  largo = sizeof firma;
  bien(EVP_DigestSignInit(c, NULL, EVP_sha256(), NULL, par));
  bien(EVP_DigestSign(c, firma, &largo, mensaje, sizeof mensaje));
  EVP_MD_CTX_free(c);
}

static void comprobar(EVP_PKEY *par) {
  EVP_MD_CTX *c = EVP_MD_CTX_new();
  bien(EVP_DigestVerifyInit(c, NULL, EVP_sha256(), NULL, par));
  bien(EVP_DigestVerify(c, firma, largo, mensaje, sizeof mensaje));
  EVP_MD_CTX_free(c);
}

static void codigo(EVP_PKEY *par) {
  static EVP_MAC_CTX *con_clave;
  unsigned char sale[32];
  size_t cuanto;
  (void)par;
  if (con_clave == NULL) {
    OSSL_PARAM p[] = {
        OSSL_PARAM_construct_utf8_string("digest", (char[]){"SHA256"}, 0),
        OSSL_PARAM_construct_end()};
    con_clave = EVP_MAC_CTX_new(EVP_MAC_fetch(NULL, "HMAC", NULL));
    bien(EVP_MAC_init(con_clave, clave, sizeof clave, p));
  }
  bien(EVP_MAC_init(con_clave, NULL, 0, NULL)); // la misma clave
  bien(EVP_MAC_update(con_clave, mensaje, sizeof mensaje));
  bien(EVP_MAC_final(con_clave, sale, &cuanto, sizeof sale));
}
// endregion

static double tarda(void (*hace)(EVP_PKEY *), EVP_PKEY *par, int veces) {
  double mejor = 1e9;
  for (int tanda = 0; tanda < TANDAS; tanda++) {
    double antes = ahora();
    for (int n = 0; n < veces; n++) hace(par);
    double una = (ahora() - antes) / veces;
    if (una < mejor) mejor = una;
  }
  return mejor;
}

int main(void) {
  EVP_PKEY *par = EVP_RSA_gen(2048);
  if (par == NULL) abort();
  double firma_en = tarda(firmar, par, 1);
  double comprueba_en = tarda(comprobar, par, 10);
  double codigo_en = tarda(codigo, par, 1000);
  printf("firmar con RSA de 2048 bits  %8.2f microsegundos\n", firma_en);
  printf("comprobar la firma           %8.2f\n", comprueba_en);
  printf("HMAC con SHA-256             %8.2f\n", codigo_en);
  printf("firmar cuesta como %.0f códigos\n", firma_en / codigo_en);
}
