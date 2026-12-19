set -e
$PY build/horizon/update.py
sh build/lo.sh delivery/{Report,Speech}.docx
$PY build/view.py Report 148 5
$PY build/view.py Speech 190 3
