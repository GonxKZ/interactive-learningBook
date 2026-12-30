clima=sol
informa() { echo "$clima"; }
bloque() {
  informa
  local clima=lluvia
  informa
  echo "$clima"
}
bloque
