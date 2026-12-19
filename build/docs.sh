export D
$PY build/docs.py && sh build/lo.sh delivery/Report.docx delivery/Speech.docx
$PY build/view.py Report 155 5
$PY build/view.py Speech 190 3
