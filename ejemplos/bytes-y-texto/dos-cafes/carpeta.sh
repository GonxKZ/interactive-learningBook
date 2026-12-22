mkdir carpeta
cd carpeta
touch "$(printf 'caf\u00e9.txt')" "$(printf 'cafe\u0301.txt')"
ls
