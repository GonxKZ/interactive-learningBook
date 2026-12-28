# Cada línea del programa, con los nombres de sus fichas. Los operadores y los nombres salen como están escritos.
python3 -m tokenize "$1" | awk '
  $2 == "ENCODING" || $2 == "ENDMARKER" { next }
  $2 == "NEWLINE" { print linea " NEWLINE"; linea = ""; next }
  $2 == "INDENT" || $2 == "DEDENT" { linea = linea " " $2; next }
  { gsub("\x27", "", $3); linea = linea " " $3 }
  END { if (linea != "") print linea }' | sed 's/^ //'
