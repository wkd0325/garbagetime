import sys, pathlib

code = pathlib.Path(r'c:\가비지\extracted.js').read_text(encoding='utf-8')

def strip_code(s):
    res = []
    i = 0
    n = len(s)
    in_str = None
    in_line_cmt = False
    in_block_cmt = False
    while i < n:
        c = s[i]
        if in_line_cmt:
            if c == '\n': in_line_cmt = False; res.append(c)
            i += 1
            continue
        if in_block_cmt:
            if c == '*' and i + 1 < n and s[i+1] == '/':
                in_block_cmt = False
                i += 2
                continue
            i += 1
            continue
        if in_str:
            if c == '\\':
                i += 2
                continue
            if c == in_str:
                in_str = None
            i += 1
            continue
        if c == '/' and i + 1 < n and s[i+1] == '/':
            in_line_cmt = True
            i += 2
            continue
        if c == '/' and i + 1 < n and s[i+1] == '*':
            in_block_cmt = True
            i += 2
            continue
        if c in ('"', "'", '`'):
            in_str = c
            i += 1
            continue
        res.append(c)
        i += 1
    return ''.join(res)

clean = strip_code(code)
print('Cleaned length:', len(clean))
stack = []
for idx, ch in enumerate(clean):
    if ch in '({[':
        stack.append((ch, idx))
    elif ch in ')}]':
        if not stack:
            print(f'Extra closing {ch} at cleaned idx {idx}')
            break
        top, top_idx = stack.pop()
        expected = {'(':')', '{':'}', '[':']'}[top]
        if ch != expected:
            print(f'Mismatched {ch}, expected {expected} for {top} at {top_idx}')
            break
else:
    if stack:
        print(f'Unclosed openers: {[x[0] for x in stack[:10]]}, count={len(stack)}')
    else:
        print('All brackets/braces matched perfectly!')
