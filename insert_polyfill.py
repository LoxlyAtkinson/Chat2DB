from pathlib import Path

path = Path("playwright-mcp-workflow.js")
text = path.read_text()
old = "    if (!chatLoaded) {\n      throw new Error('Chat page did not load expected input field');\n    }\n\n    elements = parseElements(snapshotText);\n"
new = "    if (!chatLoaded) {\n      throw new Error('Chat page did not load expected input field');\n    }\n\n    await client.send('tools/call', {\n      name: 'browser_evaluate',\n      arguments: {\n        function: `() => {\n          if (!window.crypto) {\n            window.crypto = {};\n          }\n          if (!window.crypto.randomUUID) {\n            window.crypto.randomUUID = () => {\n              const template = 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx';\n              return template.replace(/[xy]/g, (c) => {\n                const r = Math.random() * 16 | 0;\n                const v = c === 'x' ? r : (r & 0x3) | 0x8;\n                return v.toString(16);\n              });\n            };\n          }\n          return 'randomUUID-ready';\n        }`\n      }\n    });\n\n    elements = parseElements(snapshotText);\n"
if old not in text:
    raise SystemExit('insertion point not found')
text = text.replace(old, new)
path.write_text(text)
