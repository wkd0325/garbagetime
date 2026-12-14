import pathlib

raw = pathlib.Path(r'c:\가비지\index.html').read_bytes()
text = raw.decode('utf-8')
print("Total chars:", len(text))
replacement_char_count = text.count('\ufffd')
print("Replacement char \ufffd count:", replacement_char_count)

# Let's see some samples of \ufffd
for i, line in enumerate(text.splitlines(), 1):
    if '\ufffd' in line:
        print(f"Line {i}: {line[:80]}")
        if i > 50:
            break
