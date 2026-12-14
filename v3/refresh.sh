set -eu
cd "$(dirname "$0")"
seq 0 8 | xargs -P 10 -n 1 python check.py
python -c "from run import run; run(0,'ink',3);run(6,'ink',3)"
python finish.py
python gallery.py
python audit.py
python browser.py
