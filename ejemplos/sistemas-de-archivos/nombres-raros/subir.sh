mkdir -p principio/casa/obra
cd principio
ln -s casa/obra atajo
cd atajo
echo "cd ..     te deja en $(cd .. && basename "$PWD")"
echo "cd -P ..  te deja en $(cd -P .. && basename "$PWD")"
