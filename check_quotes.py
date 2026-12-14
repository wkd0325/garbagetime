import pathlib, sys

html = pathlib.Path(r'c:\가비지\index.html').read_text(encoding='utf-8')
lines = html.splitlines()

for i, line in enumerate(lines, 1):
    # check for unmatched unescaped quotes in line if it's not multiline
    # particularly single quotes
    sq_count = line.count("'") - line.count(r"\'")
    dq_count = line.count('"') - line.count(r'\"')
    # If odd number of single quotes and no template literal or multiline string
    if sq_count % 2 != 0:
        if '`' not in line and not line.strip().startswith('//') and not line.strip().startswith('/*'):
            print(f"Odd single quotes at line {i}: {line}")
    if dq_count % 2 != 0:
        if '`' not in line and not line.strip().startswith('//') and not line.strip().startswith('/*') and '<' not in line:
            print(f"Odd double quotes at line {i}: {line}")
