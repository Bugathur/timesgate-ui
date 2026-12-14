set -eu
cd "$(dirname "$0")"
mkdir -p /tmp/tg-v3
node data.cjs >/tmp/d
seq 0 8 | xargs -P 10 -n 1 python check.py
seq 0 8 | xargs -P 10 -n 1 sh -c 'python run.py "$0" active error art cpu gpu ink'
python finish.py
python gallery.py
python audit.py
python browser.py
