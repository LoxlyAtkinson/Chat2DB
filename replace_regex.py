from pathlib import Path

path = Path("playwright-mcp-workflow.js")
text = path.read_text()
old = 'const regex = /-\\s+([A-Za-z ]+?)\\s+"((?:\\\\"|[^"])*)"(?:\\s+\\[[^\\]]+\\])*\\s+\\[ref=([^\\]]+)\\](.*)/;'
new = 'const regex = /-\\s+(?:\'|\")?([A-Za-z ]+?)(?:\'|\")?\\s+"((?:\\\\"|[^"])*)"(?:\\s+\\[[^\\]]+\\])*\\s+\\[ref=([^\\]]+)\\](.*)/;'
if old not in text:
    raise SystemExit('original regex not found')
text = text.replace(old, new)
path.write_text(text)
